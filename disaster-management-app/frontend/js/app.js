// Configuration
const API_URL = 'http://localhost:5000/api';
let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user'));
let socket;
let map;
let riskChart;
let currentWeatherAlertHtml = '';
let userLocation = { lat: null, lng: null }; // Phase 5: Store user coordinates globally

// DOM Elements
const offlineAlert = document.getElementById('offline-alert');
const loginItem = document.getElementById('nav-login-item');
const userItem = document.getElementById('nav-user-item');
const userNameDisplay = document.getElementById('user-name-display');
const sosBtn = document.getElementById('sos-btn');
const reportItem = document.getElementById('nav-report-item');
const resourcesItem = document.getElementById('nav-resources-item');

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
    checkConnection();
    initServiceWorker();
    await validateToken(); // silently clear stale tokens before rendering UI
    setupAuthUI();

    if (user) {
        initSocket();
    }

    // Load initial data
    fetchAnalytics();
    fetchAlerts();
    fetchWeather(); // Phase 2: Weather Widget

    // Navigation setup
    setupNavigation();

    // Setup Chatbot
    setupChatbot();

    // Dark Mode Toggle
    setupThemeToggle();

    // Auth Forms
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);

    // SOS Button
    if (sosBtn) {
        sosBtn.addEventListener('click', triggerSOS);
    }

    // Resource Form
    const resForm = document.getElementById('add-resource-form');
    if (resForm) {
        resForm.addEventListener('submit', handleAddResource);
    }
    // Privacy Toggle
    const privacyToggle = document.getElementById('location-privacy-switch');
    if (privacyToggle) {
        privacyToggle.addEventListener('change', togglePrivacySetting);
    }

    // Phase 5: Start Resource polling
    startResourcePolling();
    // Load dashboard contacts (public, on startup)
    loadDashboardContacts();
});

function checkConnection() {
    if (!navigator.onLine) {
        offlineAlert.classList.remove('d-none');
    }
    window.addEventListener('online', () => offlineAlert.classList.add('d-none'));
    window.addEventListener('offline', () => offlineAlert.classList.remove('d-none'));
}

function initServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('Service Worker registered'))
            .catch(err => console.warn('Service Worker registration failed', err));
    }
}

// Validate the stored JWT token against the server on startup.
// If it's expired or invalid (e.g. server restarted with a new secret),
// silently clear localStorage so the user is shown as logged-out
// instead of flooding the console with 401 errors.
async function validateToken() {
    if (!token) return; // no token stored, nothing to validate
    try {
        const res = await fetch(`${API_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.status === 401) {
            console.warn('Stored token is invalid or expired. Clearing auth state.');
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            token = null;
            user = null;
        }
    } catch (err) {
        // Network error (backend offline) — don't clear token, just skip.
        console.warn('Could not validate token (backend may be offline):', err.message);
    }
}

// Authentication
function setupAuthUI() {
    if (token && user) {
        loginItem.style.display = 'none';
        userItem.style.display = 'block';
        userNameDisplay.textContent = user.name;

        // Setup Role-based UI
        if (['Citizen', 'Volunteer'].includes(user.role)) {
            sosBtn.style.display = 'inline-block';
            reportItem.style.display = 'block';
            if (user.role === 'Citizen') {
                const privacyContainer = document.getElementById('privacy-toggle-container');
                const privacySwitch = document.getElementById('location-privacy-switch');
                if (privacyContainer) privacyContainer.classList.remove('d-none');

                // Initialize toggle state from user object (assume default true if undefined)
                privacySwitch.checked = user.locationSharingEnabled !== false;

                if (privacySwitch.checked) {
                    startLocationTracking();
                } else {
                    stopLocationTracking();
                }
            }
        }
        if (['Admin', 'Rescue Team'].includes(user.role)) {
            resourcesItem.style.display = 'block';
            document.getElementById('nav-sos-item').style.display = 'block';
            startLocationTracking();
        }
        // All logged-in users see Live Feed, Missing nav items
        const incidentForm = document.getElementById('incident-form-container');
        if (incidentForm) incidentForm.style.display = 'block';
        ['nav-incidents-item', 'nav-missing-item'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'block';
        });
        // Show Upload Photo/Video button for all logged-in users
        const uploadMediaBtn = document.getElementById('upload-media-btn');
        if (uploadMediaBtn) uploadMediaBtn.classList.remove('d-none');
        // Only Admin / Rescue Team can report missing persons
        if (['Admin', 'Rescue Team'].includes(user.role)) {
            const uploadBtn = document.getElementById('upload-missing-btn');
            if (uploadBtn) uploadBtn.classList.remove('d-none');
        }
        // Show quick Response Team card to Citizens
        const respCard = document.getElementById('response-team-card');
        if (user.role === 'Citizen') {
            if (respCard) respCard.style.display = 'block';
            fetchResponseTeamSummary();
        } else {
            if (respCard) respCard.style.display = 'none';
        }
    } else {
        loginItem.style.display = 'block';
        userItem.style.display = 'none';
        sosBtn.style.display = 'none';
        reportItem.style.display = 'none';
        resourcesItem.style.display = 'none';
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data));
            token = data.token;
            user = data;

            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
            modal.hide();

            setupAuthUI();
            initSocket();
            alert('Logged in successfully!');
        } else {
            alert(data.message || 'Login failed');
        }
    } catch (err) {
        console.error(err);
        alert('Server error during login');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;

    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, role })
        });
        const data = await res.json();

        if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data));
            token = data.token;
            user = data;

            const modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
            modal.hide();

            setupAuthUI();
            initSocket();
            alert('Registered successfully!');
        } else {
            alert(data.message || 'Registration failed');
        }
    } catch (err) {
        console.error(err);
        alert('Server error during registration');
    }
}

function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    token = null;
    user = null;
    if (socket) socket.disconnect();
    setupAuthUI();
    window.location.reload();
}

// Websockets
function initSocket() {
    // Only connect if we have socket.io loaded
    if (typeof io !== 'undefined') {
        socket = io('http://localhost:5000');

        if (['Admin', 'Rescue Team'].includes(user.role)) {
            socket.emit('joinSOSRoom');

            socket.on('new_sos', (data) => {
                alert(`EMERGENCY SOS RECEIVED! Active at Lat: ${data.latitude}, Lng: ${data.longitude}`);
                fetchAnalytics();
            });

            socket.on('sos_updated', () => fetchAnalytics());
        }

        socket.on('new_alert', (alertData) => {
            fetchAlerts();
            fetchAnalytics();
            // Show browser notification if permitted
            if (Notification.permission === 'granted') {
                new Notification('Disaster Alert: ' + alertData.title, {
                    body: alertData.description
                });
            }
        });
    }
}

// Data Fetching
async function fetchAnalytics() {
    try {
        const res = await fetch(`${API_URL}/analytics`);
        if (res.ok) {
            const data = await res.json();
            document.getElementById('stat-sos').textContent = data.activeSos;
            document.getElementById('stat-alerts').textContent = data.totalAlerts;
            document.getElementById('stat-resources').textContent = data.totalResources;
        }
    } catch (e) {
        console.warn('Analytics fetch failed (offline mode)');
    }

    // Mock Chart Initialization
    initRiskChart();
}

async function fetchAlerts() {
    try {
        const res = await fetch(`${API_URL}/alerts`);
        if (res.ok) {
            const alerts = await res.json();
            const container = document.getElementById('alerts-container');
            container.innerHTML = currentWeatherAlertHtml; // Prepend weather news if available

            if (alerts.length === 0 && !currentWeatherAlertHtml) {
                container.innerHTML = '<p class="text-muted text-center mt-3">No active alerts.</p>';
                return;
            }

            alerts.forEach(alert => {
                let badgeClass = 'bg-secondary';
                if (alert.severity === 'Critical') badgeClass = 'bg-danger';
                if (alert.severity === 'High') badgeClass = 'bg-warning text-dark';

                container.innerHTML += `
                    <div class="alert bg-white border border-opacity-25 shadow-sm mb-3 rounded-4 fade-in">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="badge rounded-pill ${badgeClass} px-3 py-2 fw-medium">${alert.severity}</span>
                            <small class="text-muted fw-medium"><i class="fa-regular fa-clock me-1"></i>${new Date(alert.created_at).toLocaleDateString()}</small>
                        </div>
                        <h6 class="fw-bold mb-2 fs-5">${alert.title}</h6>
                        <p class="mb-0 text-muted lh-sm">${alert.description}</p>
                    </div>
                `;
            });
        }
    } catch (e) {
        console.warn('Alerts fetch failed');
    }
}

// Phase 2: Weather Fetch
async function fetchWeather() {
    try {
        if (!navigator.geolocation) {
            loadMockWeather();
            return;
        }

        navigator.geolocation.getCurrentPosition(async(position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            try {
                const res = await fetch(`${API_URL}/weather?lat=${lat}&lon=${lon}`);
                if (res.ok) {
                    const data = await res.json();
                    updateWeatherWidget(data);
                }
            } catch (err) {
                console.warn('Weather fetch error', err);
                loadMockWeather();
            }
        }, () => loadMockWeather());

    } catch (err) {
        loadMockWeather();
    }
}

function loadMockWeather() {
    fetch(`${API_URL}/weather`)
        .then(res => res.json())
        .then(data => updateWeatherWidget(data))
        .catch(console.warn);
}

function updateWeatherWidget(data) {
    if (!data) return;
    document.getElementById('weather-temp').textContent = Math.round(data.main.temp) + '°C';
    document.getElementById('weather-desc').textContent = data.weather[0].description;
    document.getElementById('weather-loc').textContent = data.name + ' Weather';

    // Update Icon
    const iconBase = data.weather[0].icon;
    const iconClassMap = {
        '01d': 'fa-sun text-warning',
        '01n': 'fa-moon text-secondary',
        '02d': 'fa-cloud-sun text-warning',
        '02n': 'fa-cloud-moon text-secondary',
        '03d': 'fa-cloud text-secondary',
        '03n': 'fa-cloud text-secondary',
        '04d': 'fa-cloud text-secondary',
        '04n': 'fa-cloud text-secondary',
        '09d': 'fa-cloud-showers-heavy text-info',
        '09n': 'fa-cloud-showers-heavy text-info',
        '10d': 'fa-cloud-sun-rain text-info',
        '10n': 'fa-cloud-moon-rain text-info',
        '11d': 'fa-bolt text-warning',
        '11n': 'fa-bolt text-warning',
        '13d': 'fa-snowflake text-primary',
        '13n': 'fa-snowflake text-primary',
        '50d': 'fa-smog text-secondary',
        '50n': 'fa-smog text-secondary'
    };

    const iconElement = document.getElementById('weather-icon');
    const bgElement = document.getElementById('weather-icon-bg');

    if (iconElement && iconClassMap[iconBase]) {
        iconElement.className = `fas ${iconClassMap[iconBase]} fs-2`;
        // Match bg color to icon color
        if (iconClassMap[iconBase].includes('text-warning')) {
            bgElement.className = "bg-warning bg-opacity-10 rounded-circle p-3 me-3 text-warning";
        } else if (iconClassMap[iconBase].includes('text-info')) {
            bgElement.className = "bg-info bg-opacity-10 rounded-circle p-3 me-3 text-info";
        } else {
            bgElement.className = "bg-secondary bg-opacity-10 rounded-circle p-3 me-3 text-secondary";
        }
    }

    // Inject Weather News into Alerts Feed
    currentWeatherAlertHtml = `
        <div class="alert bg-primary bg-opacity-10 border border-primary border-opacity-25 shadow-sm mb-3 rounded-4 fade-in">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="badge rounded-pill bg-info text-dark px-3 py-2 fw-medium">Weather Advisory</span>
                <small class="text-primary fw-medium"><i class="fa-solid fa-cloud-sun me-1"></i>Live Local</small>
            </div>
            <h6 class="fw-bold mb-2 fs-5 text-primary">${data.name} Weather Update</h6>
            <p class="mb-0 text-muted lh-sm">Current temperature is <strong>${Math.round(data.main.temp)}°C</strong> with ${data.weather[0].description}. Please stay safe and monitor regional forecasts.</p>
        </div>
    `;
    fetchAlerts(); // Refresh alerts to show weather card at top
}

// SOS Logic
function triggerSOS() {
    if (!navigator.geolocation) {
        return alert('Geolocation is not supported by your browser.');
    }

    sosBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i> SENDING...';
    sosBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(async(position) => {
        try {
            const res = await fetch(`${API_URL}/sos`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                })
            });

            if (res.ok) {
                alert('SOS Triggered! Rescue teams have been notified of your location.');
            } else {
                alert('Failed to send SOS.');
            }
        } catch (error) {
            console.error(error);
            alert('Network error sending SOS.');
        } finally {
            sosBtn.innerHTML = '<i class="fa-solid fa-triangle-exclamation fa-beat me-2"></i> EMERGENCY SOS';
            sosBtn.disabled = false;
        }
    }, (error) => {
        alert('Could not get your location for SOS.');
        sosBtn.innerHTML = '<i class="fa-solid fa-triangle-exclamation fa-beat me-2"></i> EMERGENCY SOS';
        sosBtn.disabled = false;
    });
}

// Phase 4: Location Privacy Toggle
async function togglePrivacySetting(e) {
    const isEnabled = e.target.checked;
    try {
        const res = await fetch(`${API_URL}/users/privacy`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
            if (isEnabled) {
                startLocationTracking();
            } else {
                stopLocationTracking();
            }
            // Show brief toast/alert
            const msg = isEnabled ? 'Location sharing enabled' : 'Location sharing disabled';
            console.log(msg);
        } else {
            e.target.checked = !isEnabled; // Revert visually
            alert('Failed to update privacy settings');
        }
    } catch (err) {
        e.target.checked = !isEnabled; // Revert visually
        alert('Error updating privacy settings');
    }
}

// Phase 3/4: Location Tracking & Privacy
let locationWatchId;

function stopLocationTracking() {
    if (locationWatchId) {
        navigator.geolocation.clearWatch(locationWatchId);
        locationWatchId = null;
    }
    // Optionally wipe location from DB for total privacy on disable
    fetch(`${API_URL}/users/location`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ latitude: 0, longitude: 0 })
    }).catch(e => console.warn('Could not wipe location'));
}

function startLocationTracking() {
    if (!navigator.geolocation || !token) return;

    if (locationWatchId) navigator.geolocation.clearWatch(locationWatchId);

    locationWatchId = navigator.geolocation.watchPosition(async(position) => {
        userLocation.lat = position.coords.latitude;
        userLocation.lng = position.coords.longitude;
        try {
            await fetch(`${API_URL}/users/location`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                })
            });
            // Silently update
        } catch (e) {
            console.warn('Silent location update failed');
        }
    }, (err) => {
        console.warn('Location tracking denied/error');
    }, {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000
    });
}

// Live Map Integration
function initMap() {
    if (map) return; // already initialized

    map = L.map('main-map').setView([20.5937, 78.9629], 5); // Default to India center

    // Phase 4: Conditional Map Tiles (Dark Mode support)
    const isDark = document.body.classList.contains('dark-mode');
    const tileUrl = isDark ?
        'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' :
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    L.tileLayer(tileUrl, {
        attribution: isDark ? '&copy; <a href="https://carto.com/attributions">CARTO</a>' : '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Fetch and plot locations
    fetch(`${API_URL}/locations`)
        .then(res => res.json())
        .then(locations => {
            locations.forEach(loc => {
                let color = '#0d6efd'; // Primary / Relief Camp
                let iconStr = 'fa-hospital';

                if (loc.type === 'Danger Zone') {
                    color = '#dc3545'; // Danger
                    iconStr = 'fa-skull-crossbones';
                } else if (loc.type === 'Safe Zone') {
                    color = '#198754'; // Success
                    iconStr = 'fa-shield-heart';
                }

                // Custom DivIcon for Leaflet
                const customIcon = L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div style="background-color:${color}; width:30px; height:30px; border-radius:50%; display:flex; align-items:center; justify-content:center; color:white; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"><i class="fa-solid ${iconStr}"></i></div>`,
                    iconSize: [30, 30],
                    iconAnchor: [15, 15]
                });

                L.marker([loc.latitude, loc.longitude], { icon: customIcon })
                    .addTo(map)
                    .bindPopup(`
                    <div class="p-2 text-center">
                        <span class="badge text-white mb-2" style="background-color:${color}">${loc.type}</span>
                        <h6 class="fw-bold mb-0">${loc.name}</h6>
                    </div>
                 `);
            });
        })
        .catch(err => console.warn('Could not load map locations'));

    // Phase 3: Plot Citizen Locations for Rescue Teams
    if (user && ['Rescue Team', 'Admin'].includes(user.role)) {
        fetch(`${API_URL}/users/citizens/locations`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })
            .then(res => res.json())
            .then(citizens => {
                const citizenIcon = L.divIcon({
                    className: 'custom-div-icon pulse-marker',
                    html: `<div style="background-color:#6f42c1; width:24px; height:24px; border-radius:50%; display:flex; align-items:center; justify-content:center; color:white; border: 2px solid white; box-shadow: 0 0 10px rgba(111, 66, 193, 0.8);"><i class="fa-solid fa-person text-sm"></i></div>`,
                    iconSize: [24, 24],
                    iconAnchor: [12, 12]
                });

                citizens.forEach(c => {
                    const coords = c.location.coordinates;
                    if (coords && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)) {
                        L.marker([coords[1], coords[0]], { icon: citizenIcon })
                            .addTo(map)
                            .bindPopup(`<b>Citizen:</b> ${c.name}`);
                    }
                });
            })
            .catch(err => console.warn('Could not load citizen locations'));
    }
}
// Mock Chart
function initRiskChart() {
    const ctxElement = document.getElementById('riskChart');
    if (!ctxElement || riskChart) return;

    riskChart = new Chart(ctxElement, {
        type: 'doughnut',
        data: {
            labels: ['Flood Risk', 'Earthquake Risk', 'Safe Zones'],
            datasets: [{
                data: [45, 25, 30],
                backgroundColor: ['#0dcaf0', '#fd7e14', '#198754'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

// Navigation View swapping
function setupNavigation() {
    const allSections = [
        document.getElementById('dashboard-section'),
        document.getElementById('map-section'),
        document.getElementById('resources-section'),
        document.getElementById('sos-section'),
        document.getElementById('incidents-section'),
        document.getElementById('personnel-section'),
        document.getElementById('missing-section')
    ];

    function hideAll() {
        allSections.forEach(s => { if (s) s.style.display = 'none'; });
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    }

    document.getElementById('nav-dashboard').addEventListener('click', (e) => {
        e.preventDefault();
        hideAll();
        document.getElementById('dashboard-section').style.display = 'block';
        e.target.classList.add('active');
        fetchAnalytics();
        fetchAlerts();
    });

    document.getElementById('nav-map').addEventListener('click', (e) => {
        e.preventDefault();
        hideAll();
        document.getElementById('map-section').style.display = 'block';
        e.target.classList.add('active');
        initMap();
        setTimeout(() => map.invalidateSize(), 100);
    });

    const navLinks = [
        { id: 'nav-resources', section: 'resources-section', fn: () => fetchResourcesList() },
        { id: 'nav-sos', section: 'sos-section', fn: () => fetchSOSAlerts() },
        { id: 'nav-incidents', section: 'incidents-section', fn: () => fetchIncidents() },
        { id: 'nav-missing', section: 'missing-section', fn: () => fetchMissingPersons() }
    ];

    navLinks.forEach(({ id, section, fn }) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                hideAll();
                const sec = document.getElementById(section);
                if (sec) sec.style.display = 'block';
                e.target.classList.add('active');
                if (fn) fn();
            });
        }
    });
}

// Load rescue team contacts onto the dashboard (no login required for GET /personnel)
async function loadDashboardContacts() {
    const grid = document.getElementById('dashboard-contacts-grid');
    if (!grid) return;
    try {
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
        const res = await fetch(`${API_URL}/personnel`, { headers });
        if (!res.ok) {
            grid.innerHTML = `<div class="col-12 text-center text-muted py-3"><i class="fa-solid fa-lock me-2"></i>Log in to view rescue team contacts.</div>`;
            return;
        }
        const personnel = await res.json();
        if (!personnel.length) {
            grid.innerHTML = `<div class="col-12 text-muted py-3"><i class="fa-solid fa-info-circle me-2"></i>No rescue personnel listed yet.</div>`;
            return;
        }
        const roleBadge = { 'Rescue Team': 'danger', 'Commander': 'warning', 'Medical': 'success', 'Drone Operator': 'primary', 'Volunteer': 'info' };
        const roleIcon = { 'Rescue Team': 'fa-person-military-rifle', 'Commander': 'fa-star', 'Medical': 'fa-kit-medical', 'Drone Operator': 'fa-drone', 'Volunteer': 'fa-hand-holding-heart' };
        grid.innerHTML = personnel.map(p => {
            const badge = roleBadge[p.role] || 'secondary';
            const icon = roleIcon[p.role] || 'fa-user-shield';
            return `
            <div class="col-sm-6 col-lg-4 col-xl-3">
              <div class="card border-0 shadow-sm rounded-4 h-100 hover-elevate">
                <div class="card-body p-3 d-flex align-items-center gap-3">
                  <div class="bg-${badge} bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style="width:52px;height:52px">
                    <i class="fa-solid ${icon} text-${badge} fs-5"></i>
                  </div>
                  <div class="flex-grow-1 min-width-0">
                    <div class="fw-bold text-truncate">${p.name}</div>
                    <span class="badge bg-${badge} rounded-pill mb-1" style="font-size:.65rem">${p.role}</span>
                    <div class="text-muted small text-truncate">${p.unit}</div>
                  </div>
                  <a href="tel:${p.contactNumber}" class="btn btn-${p.isAvailable ? 'success' : 'secondary'} rounded-circle flex-shrink-0 p-2" title="Call ${p.contactNumber}" style="width:40px;height:40px">
                    <i class="fa-solid fa-phone"></i>
                  </a>
                </div>
              </div>
            </div>`;
        }).join('');
    } catch (e) {
        if (grid) grid.innerHTML = `<div class="col-12 text-danger py-3">Could not load contacts.</div>`;
    }
}

// Open the incident report form when the Upload Photo/Video button is clicked
function openIncidentForm() {
    // Navigate to incidents section first
    document.getElementById('nav-incidents')?.click();
    // Then scroll to and show the form
    setTimeout(() => {
        const form = document.getElementById('incident-form-container');
        if (form) {
            form.style.display = 'block';
            form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, 100);
}

// Phase 6+: SOS Alerts Feed for Rescue Team
let allSOSAlerts = [];
async function fetchSOSAlerts() {
    try {
        const res = await fetch(`${API_URL}/sos`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) return;
        allSOSAlerts = await res.json();
        renderSOSCards(allSOSAlerts);
    } catch (e) {
        console.warn('Could not fetch SOS alerts', e);
    }
}

function renderSOSCards(alerts) {
    const grid = document.getElementById('sos-cards-grid');
    if (!grid) return;
    if (alerts.length === 0) {
        grid.innerHTML = '<div class="col-12 text-center text-muted py-5"><i class="fa-solid fa-check-circle fs-2 d-block mb-3 text-success"></i>No active SOS alerts. All clear!</div>';
        return;
    }
    const statusColors = { Pending: 'danger', 'In Progress': 'warning', Resolved: 'success' };
    grid.innerHTML = alerts.map(s => {
                const color = statusColors[s.status] || 'danger';
                const timeAgo = timeSince(new Date(s.createdAt));
                const mapsUrl = `https://maps.google.com/?q=${s.latitude},${s.longitude}`;
                return `
        <div class="col-md-6 col-lg-4" data-sos-id="${s._id}" data-sos-status="${s.status}">
          <div class="card border-0 shadow rounded-4 overflow-hidden border-start border-5 border-${color}">
            <div class="card-body p-3">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <span class="badge bg-${color} rounded-pill mb-1">${s.status}</span>
                  <h6 class="fw-bold mb-0">${s.user?.name || 'Unknown Citizen'}</h6>
                  <small class="text-muted">${s.user?.email || ''}</small>
                </div>
                <small class="text-muted">${timeAgo}</small>
              </div>
              <div class="bg-light rounded-3 p-2 mb-3">
                <i class="fa-solid fa-location-dot text-danger me-1"></i>
                <small class="fw-medium">Lat: ${s.latitude?.toFixed(4)}, Lng: ${s.longitude?.toFixed(4)}</small>
                <a href="${mapsUrl}" target="_blank" class="btn btn-sm btn-outline-primary ms-2 rounded-pill py-0 px-2" style="font-size:0.7rem">
                  <i class="fa-solid fa-map-location me-1"></i>View Map
                </a>
              </div>
              ${s.assigned_to ? `<p class="small text-muted mb-2"><i class="fa-solid fa-user-shield me-1"></i>Assigned to: <strong>${s.assigned_to.name || 'Team Member'}</strong></p>` : ''}
              <div class="d-flex gap-2">
                ${s.status === 'Pending' ? `<button class="btn btn-sm btn-warning rounded-pill fw-bold" onclick="updateSOSStatus('${s._id}', 'In Progress')"><i class="fa-solid fa-person-running me-1"></i>Respond</button>` : ''}
                ${s.status !== 'Resolved' ? `<button class="btn btn-sm btn-success rounded-pill fw-bold" onclick="updateSOSStatus('${s._id}', 'Resolved')"><i class="fa-solid fa-check me-1"></i>Resolve</button>` : '<span class="badge bg-success rounded-pill align-self-center px-3 py-2"><i class="fa-solid fa-check-double me-1"></i>Resolved</span>'}
              </div>
            </div>
          </div>
        </div>`;
    }).join('');
}

function filterSOS(status, btn) {
    document.querySelectorAll('#sos-section .btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    const filtered = status === 'all' ? allSOSAlerts : allSOSAlerts.filter(s => s.status === status);
    renderSOSCards(filtered);
}

async function updateSOSStatus(id, status) {
    try {
        const res = await fetch(`${API_URL}/sos/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ status })
        });
        if (res.ok) {
            await fetchSOSAlerts();
        }
    } catch (e) {
        alert('Could not update SOS status');
    }
}

function setupChatbot() {
    const form = document.getElementById('chat-form');
    const input = document.getElementById('chat-input');
    const messages = document.getElementById('chat-messages');
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const msg = input.value.trim();
        if(!msg) return;
        
        // Add User message
        messages.innerHTML += `
            <div class="chat-message user mb-3 text-end">
                <div class="bg-white border p-2 rounded-3 d-inline-block shadow-sm" style="max-width: 85%;">
                    ${msg}
                </div>
            </div>
        `;
        input.value = '';
        messages.scrollTop = messages.scrollHeight;
        
        try {
            const res = await fetch(`${API_URL}/chatbot`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: msg })
            });
            const data = await res.json();
            
            messages.innerHTML += `
                <div class="chat-message bot mb-3">
                    <div class="bg-primary text-white p-2 rounded-3 d-inline-block shadow-sm" style="max-width: 85%;">
                        ${data.reply}
                    </div>
                </div>
            `;
            messages.scrollTop = messages.scrollHeight;
            
        } catch(e) {
            console.error('Chat error', e);
        }
    });
}

// Dark Mode Toggle Logic
function setupThemeToggle() {
    const toggleBtn = document.getElementById('themeToggleBtn');
    const body = document.body;
    
    // Check local storage
    if (localStorage.getItem('theme') === 'dark') {
        body.classList.add('dark-mode');
        updateThemeIcon(toggleBtn, true);
        if(riskChart) Chart.defaults.color = '#fff';
    } else {
        if(riskChart) Chart.defaults.color = '#666';
    }

    toggleBtn.addEventListener('click', () => {
        body.classList.toggle('dark-mode');
        const isDark = body.classList.contains('dark-mode');
        
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        updateThemeIcon(toggleBtn, isDark);
        
        // Update Chart text color if rendered
        if (riskChart) {
            Chart.defaults.color = isDark ? '#fff' : '#666';
            riskChart.update();
        }
        
        // Phase 4: Re-render map tiles for Dark Mode
        if (document.getElementById('main-map').style.display !== 'none') {
            initMap();
        }
    });
}

function updateThemeIcon(btn, isDark) {
    if (isDark) {
        btn.innerHTML = '<i class="fas fa-sun text-warning"></i>';
    } else {
        btn.innerHTML = '<i class="fas fa-moon text-secondary"></i>';
    }
}

// Phase 3: Resource Management
async function handleAddResource(e) {
    e.preventDefault();
    const name = document.getElementById('res-name').value;
    const type = document.getElementById('res-type').value;
    const quantity = document.getElementById('res-qty').value;
    const unit = document.getElementById('res-unit').value;
    const status = document.getElementById('res-status').value;
    const resId = document.getElementById('add-resource-form').dataset.editId;

    try {
        const url = resId ? `${API_URL}/resources/${resId}` : `${API_URL}/resources`;
        const method = resId ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method: method,
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ name, type, quantity, unit, status, latitude: userLocation.lat, longitude: userLocation.lng })
        });
        const data = await res.json();
        
        if (res.ok) {
            document.getElementById('add-resource-form').reset();
            delete document.getElementById('add-resource-form').dataset.editId;
            document.querySelector('#add-resource-form button[type="submit"]').textContent = 'Update Inventory';
            alert('Resource saved successfully');
            fetchResourcesList();
            fetchAnalytics(); // Update stats
        } else {
            alert(data.message || 'Failed to add resource');
        }
    } catch (err) {
        alert('Server error adding resource');
    }
}

// Phase 5: Polling & Geofencing Resources
let resourcePollInterval;

function startResourcePolling() {
    fetchResourcesList(); // Initial fetch
    if (resourcePollInterval) clearInterval(resourcePollInterval);
    resourcePollInterval = setInterval(fetchResourcesList, 15000); // 15s poll
}

async function fetchResourcesList() {
    try {
        let url = `${API_URL}/resources`;
        
        // If citizen and location known, filter by proximity
        if (user && user.role === 'Citizen' && userLocation.lat !== null) {
            url += `?lat=${userLocation.lat}&lng=${userLocation.lng}`;
        }

        const res = await fetch(url);
        if (res.ok) {
            const resources = await res.json();
            const tbody = document.getElementById('inventory-tbody');
            if(!tbody) return; // Not on dashboard
            tbody.innerHTML = '';
            
            if (resources.length === 0) {
                const emptyMsg = (user && user.role === 'Citizen') 
                    ? 'No local resources available within 10km.' 
                    : 'No inventory data available.';
                tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">${emptyMsg}</td></tr>`;
                return;
            }
            
            // Define max stock for progress bar calc (Mock max value for viz)
            const MAX_STOCK = 500; 

            resources.forEach(r => {
                let catClass = 'bg-primary';
                if (r.type === 'Food') catClass = 'bg-success';
                if (r.type === 'Medicine') catClass = 'bg-danger';
                if (r.type === 'Shelter') catClass = 'bg-info text-dark';
                
                let statusClass = 'text-success';
                let progressClass = 'bg-success';
                if (r.status === 'Low Stock') { statusClass = 'text-warning'; progressClass = 'bg-warning'; }
                if (r.status === 'Depleted') { statusClass = 'text-danger'; progressClass = 'bg-danger'; }
                if (r.status === 'En Route') { statusClass = 'text-primary'; progressClass = 'bg-primary progress-bar-striped progress-bar-animated'; }

                let percent = Math.min((r.quantity / MAX_STOCK) * 100, 100);
                if (r.status === 'Depleted') percent = 0;

                const isRescue = user && ['Admin', 'Rescue Team'].includes(user.role);
                
                let actionsHtml = '';
                if (isRescue) {
                    actionsHtml = `
                        <button class="btn btn-sm btn-outline-secondary me-1" onclick='editResource(${JSON.stringify(r).replace(/'/g, "&#39;")})'><i class="fa-solid fa-pen"></i></button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteResource('${r._id}')"><i class="fa-solid fa-trash"></i></button>
                    `;
                }

                tbody.innerHTML += `
                    <tr>
                        <td class="fw-bold">${r.name}</td>
                        <td><span class="badge rounded-pill ${catClass}">${r.type}</span></td>
                        <td style="width: 25%;">
                            <div class="d-flex justify-content-between align-items-center mb-1">
                                <span class="small fw-bold">${r.quantity} ${r.unit}</span>
                            </div>
                            <div class="progress" style="height: 8px;">
                                <div class="progress-bar ${progressClass}" role="progressbar" style="width: ${percent}%;"></div>
                            </div>
                        </td>
                        <td class="fw-bold ${statusClass}">${r.status}</td>
                        <td class="text-end">${actionsHtml}</td>
                    </tr>
                `;
            });
        }
    } catch (e) {
        console.warn('Could not fetch resources list');
    }
}

async function deleteResource(id) {
    if (!confirm('Are you sure you want to delete this resource?')) return;
    try {
        const res = await fetch(`${API_URL}/resources/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            fetchResourcesList();
            fetchAnalytics();
        } else {
            alert('Failed to delete resource.');
        }
    } catch (e) {
        alert('Server error while deleting resource');
    }
}

function editResource(resource) {
    document.getElementById('res-name').value = resource.name;
    document.getElementById('res-type').value = resource.type;
    document.getElementById('res-qty').value = resource.quantity;
    document.getElementById('res-unit').value = resource.unit;
    document.getElementById('res-status').value = resource.status || 'In Stock';
    
    const form = document.getElementById('add-resource-form');
    form.dataset.editId = resource._id;
    
    document.querySelector('#add-resource-form button[type="submit"]').innerHTML = '<i class="fa-solid fa-floppy-disk me-2"></i> Save Changes';
}

// === PHASE 7: MODULE 1 - INCIDENT REPORTS ===
document.addEventListener('DOMContentLoaded', () => {
    const incidentForm = document.getElementById('incident-report-form');
    if (incidentForm) incidentForm.addEventListener('submit', submitIncidentReport);
    
    const missingForm = document.getElementById('missing-person-form');
    if (missingForm) missingForm.addEventListener('submit', submitMissingPerson);
    
    const personnelSearch = document.getElementById('personnel-search');
    if (personnelSearch) {
        personnelSearch.addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase();
            document.querySelectorAll('#personnel-tbody tr').forEach(row => {
                row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
            });
        });
    }
    
    // Initial data load
    fetchIncidents();
    fetchMissingPersons();
    if (token) {
        fetchRescuePersonnel();
        fetchResponseTeamSummary();
    }
});

async function fetchIncidents() {
    try {
                const feed = document.getElementById('incidents-feed');
                if (feed) {
                        feed.innerHTML = `
                            <div class="col-md-6 col-lg-4">
                                <div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
                                    <div class="skeleton skeleton-img"></div>
                                    <div class="card-body p-3">
                                        <div class="skeleton skeleton-line" style="width:40%"></div>
                                        <div class="skeleton skeleton-line" style="width:80%"></div>
                                        <div class="skeleton skeleton-line" style="width:60%"></div>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-6 col-lg-4">
                                <div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
                                    <div class="skeleton skeleton-img"></div>
                                    <div class="card-body p-3">
                                        <div class="skeleton skeleton-line" style="width:40%"></div>
                                        <div class="skeleton skeleton-line" style="width:80%"></div>
                                    </div>
                                </div>
                            </div>`;
                }
                const res = await fetch(`${API_URL}/incidents`);
        if (!res.ok) return;
        const reports = await res.json();
                if (!feed) return;
        
        if (reports.length === 0) {
            feed.innerHTML = '<div class="col-12 text-center text-muted py-5"><i class="fa-solid fa-satellite-dish fs-2 d-block mb-3 text-primary"></i>No incidents reported yet. Be the first to report!</div>';
            return;
        }
        
        const catColors = { Flood: 'primary', Fire: 'danger', Earthquake: 'warning', Accident: 'secondary', Medical: 'success', Other: 'info' };
        
        feed.innerHTML = reports.map(r => {
            const color = catColors[r.category] || 'info';
            const timeAgo = timeSince(new Date(r.createdAt));
        const mediaBase = r.mediaUrl && r.mediaUrl.startsWith('/') ? 'http://localhost:5000' : '';
            const mediaHtml = r.mediaUrl 
                ? (r.mediaType === 'video' 
                    ? `<video src="${mediaBase}${r.mediaUrl}" class="card-img-top rounded-3" style="max-height:200px;object-fit:cover" controls playsinline></video>`
                    : `<img src="${mediaBase}${r.mediaUrl}" class="card-img-top rounded-3" style="max-height:200px;object-fit:cover" loading="lazy" alt="Incident">`)
                : '';
            return `
            <div class="col-md-6 col-lg-4">
              <div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden hover-elevate">
                <div class="card-body p-3">
                  ${mediaHtml}
                  <div class="d-flex align-items-center gap-2 mt-2 mb-2">
                    <span class="badge bg-${color} rounded-pill">${r.category}</span>
                    <small class="text-muted">${timeAgo}</small>
                  </div>
                  <p class="card-text mb-2">${r.description}</p>
                  ${r.location_address && r.location_address !== 'Unknown Location' ? `<small class="text-muted"><i class="fa-solid fa-location-dot me-1"></i>${r.location_address}</small>` : ''}
                  <div class="d-flex align-items-center mt-2 pt-2 border-top">
                    <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(r.user?.name || 'User')}&background=random&size=24" class="rounded-circle me-2" width="24" height="24" alt="">
                    <small class="fw-medium">${r.user?.name || 'Anonymous'}</small>
                  </div>
                </div>
              </div>
            </div>`;
        }).join('');
    } catch (e) {
        console.warn('Could not fetch incidents', e);
    }
}

async function submitIncidentReport(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin me-2"></i>Submitting...';
    
    const formData = new FormData();
    formData.append('description', document.getElementById('incident-description').value);
    formData.append('category', document.getElementById('incident-category').value);
    formData.append('location_address', document.getElementById('incident-location').value);
    const mediaFile = document.getElementById('incident-media').files[0];
    if (mediaFile) formData.append('media', mediaFile);
    
    try {
        const res = await fetch(`${API_URL}/incidents`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });
        if (res.ok) {
            e.target.reset();
            await fetchIncidents();
            alert('Incident reported successfully!');
        } else {
            const d = await res.json();
            alert(d.message || 'Failed to submit report');
        }
    } catch (err) {
        alert('Network error submitting report');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-circle-exclamation me-2"></i>Submit Report';
    }
}

// === PHASE 7: MODULE 2 - RESCUE PERSONNEL DIRECTORY ===
async function fetchRescuePersonnel() {
    try {
        const tbody = document.getElementById('personnel-tbody');
        if (tbody) {
            tbody.innerHTML = `
                <tr><td colspan="6">
                    <div class="d-flex gap-3 align-items-center">
                        <div class="skeleton" style="width:48px;height:48px;border-radius:50%"></div>
                        <div style="flex:1">
                            <div class="skeleton skeleton-line" style="width:40%"></div>
                            <div class="skeleton skeleton-line" style="width:60%"></div>
                        </div>
                    </div>
                </td></tr>`;
        }
        const res = await fetch(`${API_URL}/personnel`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) return;
        const personnel = await res.json();
        if (!tbody) return;
        
        if (personnel.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No personnel listed yet. Admin can add members.</td></tr>';
            return;
        }
        
        tbody.innerHTML = personnel.map(p => `
            <tr class="align-middle">
                <td class="fw-bold">
                    ${p.isDroneOperator ? '<i class="fa-solid fa-drone fa-sm text-primary me-2"></i>' : '<i class="fa-solid fa-person-military-rifle fa-sm text-danger me-2"></i>'}
                    ${p.name}
                </td>
                <td><span class="badge rounded-pill bg-${p.role === 'Drone Operator' ? 'primary' : p.role === 'Medical' ? 'success' : 'danger'} bg-opacity-75">${p.role}</span></td>
                <td class="text-muted">${p.unit}</td>
                <td><a href="tel:${p.contactNumber}" class="btn btn-sm btn-outline-success rounded-pill fw-medium">\u260e ${p.contactNumber}</a></td>
                <td class="text-center">${p.isDroneOperator ? '<span class="badge bg-primary rounded-pill"><i class="fa-solid fa-drone me-1"></i>Yes</span>' : '<span class="text-muted small">—</span>'}</td>
                <td class="text-center">${p.isAvailable ? '<span class="badge bg-success rounded-pill">Available</span>' : '<span class="badge bg-secondary rounded-pill">Busy</span>'}</td>
            </tr>
        `).join('');
    } catch (e) {
        console.warn('Could not fetch rescue personnel', e);
    }
}

// === PHASE 7: MODULE 3 - MISSING PERSONS BUREAU ===
async function fetchMissingPersons() {
    try {
                const grid = document.getElementById('missing-persons-grid');
                if (grid) {
                        grid.innerHTML = `
                            <div class="col-md-4 col-lg-3">
                                <div class="card border-0 shadow rounded-4 overflow-hidden">
                                    <div class="skeleton skeleton-img"></div>
                                    <div class="card-body p-3">
                                        <div class="skeleton skeleton-line" style="width:60%"></div>
                                        <div class="skeleton skeleton-line" style="width:40%"></div>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-4 col-lg-3">
                                <div class="card border-0 shadow rounded-4 overflow-hidden">
                                    <div class="skeleton skeleton-img"></div>
                                    <div class="card-body p-3">
                                        <div class="skeleton skeleton-line" style="width:60%"></div>
                                    </div>
                                </div>
                            </div>`;
                }
                const res = await fetch(`${API_URL}/missing`);
        if (!res.ok) return;
        const persons = await res.json();
                if (!grid) return;
        
        if (persons.length === 0) {
            grid.innerHTML = '<div class="col-12 text-center text-muted py-5"><i class="fa-solid fa-face-smile fs-2 d-block mb-3 text-success"></i>No active missing persons. Stay safe!</div>';
            return;
        }
        
        grid.innerHTML = persons.map(p => {
            const statusColors = { Active: 'danger', Found: 'success', Closed: 'secondary' };
            const color = statusColors[p.status] || 'danger';
            const timeAgo = timeSince(new Date(p.createdAt));
            const photoBase = p.photoUrl && p.photoUrl.startsWith('/') ? 'http://localhost:5000' : '';
            const imgHtml = p.photoUrl
                ? `<img src="${photoBase}${p.photoUrl}" class="card-img-top" style="height:220px;object-fit:cover" alt="${p.name}" loading="lazy">`
                : `<div class="bg-secondary d-flex align-items-center justify-content-center" style="height:220px"><i class="fa-solid fa-user-large fs-1 text-white opacity-50"></i></div>`;
            
            const canUpdate = user && ['Admin', 'Rescue Team'].includes(user.role) && p.status === 'Active';
            return `
            <div class="col-md-4 col-lg-3">
              <div class="card border-0 shadow rounded-4 overflow-hidden hover-elevate h-100">
                ${imgHtml}
                <div class="card-body p-3">
                  <div class="d-flex justify-content-between align-items-start mb-1">
                    <h6 class="fw-bold mb-0">${p.name}</h6>
                    <span class="badge bg-${color} ms-2 rounded-pill">${p.status}</span>
                  </div>
                  ${p.age ? `<small class="text-muted">Age: ${p.age}</small><br>` : ''}
                  <small class="text-muted"><i class="fa-solid fa-location-dot me-1"></i>${p.lastSeenLocation}</small>
                  ${p.description ? `<p class="small mt-2 mb-1 text-muted">${p.description}</p>` : ''}
                  <small class="text-muted d-block mt-2">Reported ${timeAgo}</small>
                  ${canUpdate ? `<button class="btn btn-sm btn-success mt-2 rounded-pill w-100" onclick="markPersonFound('${p._id}')">✓ Mark as Found</button>` : ''}
                </div>
              </div>
            </div>`;
        }).join('');
    } catch (e) {
        console.warn('Could not fetch missing persons', e);
    }
}

// Response Team quick summary (for Citizen dashboard)
async function fetchResponseTeamSummary() {
        if (!token) return;
        try {
                const res = await fetch(`${API_URL}/personnel`, { headers: { 'Authorization': `Bearer ${token}` } });
                if (!res.ok) return;
                const personnel = await res.json();
                renderResponseTeamCard(personnel);
        } catch (e) {
                console.warn('Could not fetch response team summary', e);
        }
}

function renderResponseTeamCard(personnel) {
        const card = document.getElementById('response-team-card');
        const body = document.getElementById('response-team-body');
        if (!card || !body) return;
        if (!personnel || personnel.length === 0) {
                card.style.display = 'none';
                return;
        }
        // Find primary drone operator(s)
        const drones = personnel.filter(p => p.isDroneOperator || p.role === 'Drone Operator');
        const rescue = personnel.filter(p => p.role === 'Rescue Team' || p.role === 'Commander');

        let html = '';
        if (drones.length > 0) {
                const d = drones[0];
                html += `
                        <div class="contact-big">
                            <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(d.name)}&background=random" alt="${d.name}">
                            <div>
                                <div class="contact-name">${d.name} <small class="text-muted">(Drone)</small></div>
                                <div class="contact-phone"><a href="tel:${d.contactNumber}" class="btn btn-sm btn-outline-success rounded-pill">Call ${d.contactNumber}</a></div>
                            </div>
                        </div>
                `;
        }

        if (rescue.length > 0) {
                const r = rescue[0];
                html += `
                        <div class="mt-3">
                            <small class="text-muted">Nearby Rescue Team</small>
                            <div class="d-flex align-items-center justify-content-between mt-2">
                                <div>
                                    <div class="fw-bold">${r.name}</div>
                                    <div class="text-muted small">Unit: ${r.unit}</div>
                                </div>
                                <div>
                                    <a href="tel:${r.contactNumber}" class="btn btn-sm btn-danger rounded-pill">Call ${r.contactNumber}</a>
                                </div>
                            </div>
                        </div>
                `;
        }

        body.innerHTML = html || '<div class="text-muted">No quick contacts available.</div>';
        card.style.display = 'block';

        const openBtn = document.getElementById('open-full-directory');
        if (openBtn) openBtn.addEventListener('click', () => {
                document.getElementById('nav-resources')?.click();
                document.getElementById('nav-incidents')?.click();
                // Open personnel section
                document.getElementById('nav-incidents')?.classList.remove('active');
                document.getElementById('nav-resources')?.classList.remove('active');
                document.getElementById('nav-dashboard')?.classList.remove('active');
                document.getElementById('nav-open-personnel')?.click?.();
                // fallback to open personnel nav
                document.getElementById('nav-resources')?.click();
                document.getElementById('nav-incidents')?.click();
        });
}

async function submitMissingPerson(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin me-2"></i>Submitting...';
    
    const formData = new FormData();
    formData.append('name', document.getElementById('missing-name').value);
    formData.append('lastSeenLocation', document.getElementById('missing-location').value);
    const age = document.getElementById('missing-age').value;
    if (age) formData.append('age', age);
    formData.append('description', document.getElementById('missing-description').value);
    const photo = document.getElementById('missing-photo').files[0];
    if (photo) formData.append('photo', photo);
    
    try {
        const res = await fetch(`${API_URL}/missing`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });
        if (res.ok) {
            e.target.reset();
            const modal = bootstrap.Modal.getInstance(document.getElementById('missingPersonModal'));
            if (modal) modal.hide();
            await fetchMissingPersons();
        } else {
            const d = await res.json();
            alert(d.message || 'Failed to submit report');
        }
    } catch (err) {
        alert('Network error submitting report');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-bell me-2"></i>Submit Alert';
    }
}

async function markPersonFound(id) {
    try {
        const res = await fetch(`${API_URL}/missing/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ status: 'Found' })
        });
        if (res.ok) fetchMissingPersons();
    } catch (e) {
        alert('Could not update status');
    }
}

// Helper: time since
function timeSince(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return 'just now';
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
}