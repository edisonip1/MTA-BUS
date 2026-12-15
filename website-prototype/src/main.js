import { DAY_ORDER, formatHour, formatNumber, getAvailableRoutes, getAverageRidershipByHour, getLowestRidershipHours, getWindowedHourlyData } from './analysis.js';

const app = document.querySelector('#app');

app.innerHTML = `
  <main class="page-shell">
    <header class="hero">
      <div class="eyebrow"><span class="signal-dot"></span> Historical transit intelligence</div>
      <h1>Find a quieter hour to ride.</h1>
      <p>Explore historical bus ridership by route and weekday, then compare the hours inside your travel window.</p>
    </header>

    <section class="control-card" aria-labelledby="controls-title">
      <div class="section-heading">
        <div><span class="kicker">01 / Set your trip</span><h2 id="controls-title">Choose a route, day, and time window</h2></div>
        <span class="route-mark">BUS FLOW</span>
      </div>
      <form id="controls-form" class="controls-grid">
        <label class="field route-field"> <span>Bus route</span>
          <input id="route-input" list="route-options" autocomplete="off" placeholder="Search routes, e.g. Q44" required />
          <datalist id="route-options"></datalist>
        </label>
        <label class="field"> <span>Travel date</span>
          <input id="date-input" type="date" required />
        </label>
        <div class="field time-field">
          <span>Available time</span>
          <div class="range-labels"><output id="start-output"></output><span>to</span><output id="end-output"></output></div>
          <div class="range-wrap" aria-label="Available travel time">
            <div class="range-track"><span id="range-fill"></span></div>
            <input id="start-range" type="range" min="0" max="23" value="0" aria-label="Earliest available hour" />
            <input id="end-range" type="range" min="0" max="23" value="23" aria-label="Latest available hour" />
          </div>
        </div>
        <button class="primary-button" type="submit">Analyze route <span aria-hidden="true">→</span></button>
      </form>
      <p class="date-context" id="date-context"></p>
    </section>

    <section class="live-card" aria-labelledby="live-title">
      <div class="section-heading live-heading">
        <div><span class="kicker">Live / Right now</span><h2 id="live-title">See buses in motion</h2><p class="live-intro">Use the selected route and enter an MTA stop ID to see current vehicles and upcoming arrivals.</p></div>
        <span class="live-badge"><span class="live-dot"></span> MTA LIVE</span>
      </div>
      <form id="live-form" class="live-controls">
        <label class="field"><span>Stop ID</span><input id="stop-input" inputmode="numeric" pattern="[0-9]+" placeholder="e.g. 308214" required /></label>
        <button class="secondary-button" type="submit">Refresh live data <span aria-hidden="true">↻</span></button>
      </form>
      <p class="live-help">The stop ID is the numeric GTFS stop identifier. You can find it in MTA Bus Time or a stop directory.</p>
      <div id="live-status" class="live-status" role="status" aria-live="polite">Live data has not been requested yet.</div>
      <div id="live-results" class="live-results" hidden>
        <article><div class="live-result-heading"><h3>Vehicles on route</h3><span id="vehicle-count"></span></div><div id="vehicle-list" class="live-list"></div></article>
        <article><div class="live-result-heading"><h3>Arrivals at stop</h3><span id="arrival-count"></span></div><div id="arrival-list" class="live-list"></div></article>
      </div>
    </section>

    <section id="status-region" class="status" role="status" aria-live="polite"><span class="loader"></span> Loading ridership data…</section>

    <section id="results" class="results" hidden>
      <div class="result-heading"><div><span class="kicker">02 / Read the pattern</span><h2 id="chart-title">Hourly ridership</h2></div><span id="record-count" class="record-count"></span></div>
      <div class="result-grid">
        <article class="chart-card"><div id="chart" class="chart" role="img" aria-label="Hourly average ridership chart"></div><div class="chart-legend"><span class="legend-swatch"></span> Average historical ridership <span class="legend-swatch minimum-swatch"></span> Lowest hour(s)</div></article>
        <aside id="recommendation" class="recommendation-card"></aside>
      </div>
      <div class="method-note"><strong>How to read this:</strong> Each bar is the average number of riders recorded for that route and weekday across historical dates. The highlighted hour(s) have the lowest historical ridership in your selected window; that does not guarantee a quieter ride on a specific day.</div>
    </section>

    <footer>Bus Flow · A historical view of city movement</footer>
  </main>
`;

const state = { rows: [], routes: [], startHour: 0, endHour: 23 };
const elements = {
  form: document.querySelector('#controls-form'), route: document.querySelector('#route-input'), options: document.querySelector('#route-options'), date: document.querySelector('#date-input'),
  start: document.querySelector('#start-range'), end: document.querySelector('#end-range'), startOutput: document.querySelector('#start-output'), endOutput: document.querySelector('#end-output'), fill: document.querySelector('#range-fill'), context: document.querySelector('#date-context'), status: document.querySelector('#status-region'), results: document.querySelector('#results'), chartTitle: document.querySelector('#chart-title'), chart: document.querySelector('#chart'), recommendation: document.querySelector('#recommendation'), recordCount: document.querySelector('#record-count')
};
elements.liveForm = document.querySelector('#live-form');
elements.stop = document.querySelector('#stop-input');
elements.liveStatus = document.querySelector('#live-status');
elements.liveResults = document.querySelector('#live-results');
elements.vehicleList = document.querySelector('#vehicle-list');
elements.arrivalList = document.querySelector('#arrival-list');
elements.vehicleCount = document.querySelector('#vehicle-count');
elements.arrivalCount = document.querySelector('#arrival-count');

function setStatus(message, type = 'info') {
  elements.status.className = `status ${type}`;
  elements.status.innerHTML = message;
  elements.status.hidden = false;
}

function updateRange() {
  let start = Number(elements.start.value);
  let end = Number(elements.end.value);
  if (start > end) {
    if (document.activeElement === elements.start) end = start;
    else start = end;
    elements.start.value = start;
    elements.end.value = end;
  }
  state.startHour = start;
  state.endHour = end;
  elements.startOutput.value = formatHour(start);
  elements.endOutput.value = formatHour(end);
  elements.fill.style.left = `${(start / 23) * 100}%`;
  elements.fill.style.right = `${100 - (end / 23) * 100}%`;
}

function updateDateContext() {
  if (!elements.date.value) return;
  const date = new Date(`${elements.date.value}T12:00:00`);
  elements.context.textContent = `Historical comparison for ${date.toLocaleDateString(undefined, { weekday: 'long' })}s · Select a date to choose a weekday.`;
}

function renderChart(data, minimumHours) {
  if (!data.length) {
    elements.chart.innerHTML = '<div class="empty-chart">No hourly records match this route, weekday, and time window.</div>';
    return;
  }
  const max = Math.max(...data.map(({ average }) => average), 1);
  elements.chart.innerHTML = data.map(({ hour, average }) => {
    const isMinimum = minimumHours.includes(hour);
    const height = Math.max((average / max) * 100, average === 0 ? 2 : 0);
    return `<div class="bar-column"><div class="bar-value">${formatNumber(average)}</div><div class="bar ${isMinimum ? 'minimum' : ''}" style="height:${height}%" title="${formatHour(hour)}: ${formatNumber(average)} average riders"></div><div class="bar-label">${formatHour(hour)}</div></div>`;
  }).join('');
}

function renderRecommendation(data, minimumHours) {
  if (!data.length) {
    elements.recommendation.innerHTML = '<span class="kicker">03 / Recommendation</span><h3>No recommendation yet</h3><p>Try another route, weekday, or time window.</p>';
    return;
  }
  const minimum = data.find(({ hour }) => minimumHours.includes(hour)).average;
  const labels = minimumHours.map((hour) => `<li><strong>${formatHour(hour)}</strong><span>${formatNumber(minimum)} average riders</span></li>`).join('');
  elements.recommendation.innerHTML = `<span class="kicker">03 / Lowest historical ridership</span><h3>${minimumHours.length > 1 ? 'Tied hours' : 'Lowest hour'}</h3><p>Within your selected window, these hour${minimumHours.length > 1 ? 's have' : ' has'} the lowest average ridership.</p><ul>${labels}</ul>`;
}

function analyze(event) {
  event?.preventDefault();
  const route = elements.route.value.trim().toUpperCase();
  const date = new Date(`${elements.date.value}T12:00:00`);
  const day = DAY_ORDER[date.getDay()];
  if (!state.routes.includes(route)) {
    setStatus('Choose a route from the available route list before analyzing.', 'error');
    elements.results.hidden = true;
    return;
  }
  const allHours = getAverageRidershipByHour(state.rows, route, day);
  const data = getWindowedHourlyData(allHours, state.startHour, state.endHour);
  const { hours: minimumHours } = getLowestRidershipHours(data);
  elements.chartTitle.textContent = `${route} · ${day[0].toUpperCase() + day.slice(1)} ridership by hour`;
  elements.recordCount.textContent = `${data.length} hour${data.length === 1 ? '' : 's'} shown`;
  renderChart(data, minimumHours);
  renderRecommendation(data, minimumHours);
  elements.results.hidden = false;
  if (!data.length) setStatus('No ridership records found for this route, weekday, and time window.', 'error');
  else { elements.status.hidden = true; }
}

function timeSince(value) {
  if (!value) return 'time unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'time unavailable' : `${Math.max(0, Math.round((Date.now() - date.getTime()) / 60000))} min ago`;
}

function arrivalTime(value) {
  if (!value) return 'scheduled time unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function renderLiveList(container, items, emptyMessage, renderItem) {
  container.innerHTML = items.length ? items.map(renderItem).join('') : `<p class="live-empty">${emptyMessage}</p>`;
}

async function loadLive(event) {
  event?.preventDefault();
  const route = elements.route.value.trim().toUpperCase();
  const stop = elements.stop.value.trim();
  if (!state.routes.includes(route)) { elements.liveStatus.textContent = 'Choose a valid route first.'; return; }
  if (!/^\d+$/.test(stop)) { elements.liveStatus.textContent = 'Enter a numeric MTA stop ID.'; return; }
  elements.liveStatus.className = 'live-status';
  elements.liveStatus.textContent = `Requesting live ${route} data…`;
  try {
    const response = await fetch(`/api/live?route=${encodeURIComponent(route)}&stop=${encodeURIComponent(stop)}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || 'The MTA live feed could not be reached.');
    elements.liveResults.hidden = false;
    elements.vehicleCount.textContent = `${payload.vehicles.length} found`;
    elements.arrivalCount.textContent = `${payload.arrivals.length} upcoming`;
    renderLiveList(elements.vehicleList, payload.vehicles, 'No live vehicle positions were returned for this route.', (vehicle) => `<div class="live-row"><div><strong>Bus ${vehicle.vehicleId || 'unknown'}</strong><span>${vehicle.destination || 'Destination unavailable'}</span></div><div class="live-meta"><b>${vehicle.progress || 'active'}</b><span>${timeSince(vehicle.recordedAt)}</span></div></div>`);
    renderLiveList(elements.arrivalList, payload.arrivals, `No upcoming arrivals were returned for stop ${stop}.`, (arrival) => `<div class="live-row"><div><strong>${arrivalTime(arrival.expectedArrival)}</strong><span>${arrival.destination || 'Destination unavailable'}</span></div><div class="live-meta"><b>${arrival.presentableDistance || (arrival.stopsAway ? `${arrival.stopsAway} stops` : 'approaching')}</b><span>Bus ${arrival.vehicleId || 'unknown'}</span></div></div>`);
    elements.liveStatus.textContent = `Updated ${new Date(payload.fetchedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}. Live data is a snapshot; refresh to update it.`;
  } catch (error) {
    elements.liveResults.hidden = true;
    elements.liveStatus.className = 'live-status error';
    elements.liveStatus.textContent = error.message;
  }
}

async function loadData() {
  try {
    const response = await fetch('/data/ridership.json');
    if (!response.ok) throw new Error(`Data request returned ${response.status}`);
    const payload = await response.json();
    state.rows = Array.isArray(payload.rows) ? payload.rows : [];
    state.routes = getAvailableRoutes(state.rows);
    elements.options.innerHTML = state.routes.map((route) => `<option value="${route}"></option>`).join('');
    elements.route.value = state.routes[0] ?? '';
    const today = new Date();
    elements.date.value = today.toISOString().slice(0, 10);
    updateDateContext();
    updateRange();
    if (!state.rows.length) throw new Error('The data file contains no usable rows.');
    elements.status.hidden = true;
    analyze();
  } catch (error) {
    setStatus(`<strong>Ridership data is unavailable.</strong><br>Run <code>npm run build:data</code> with <code>data/Busfinal.csv</code> present, then reload the site.`, 'error');
  }
}

elements.start.addEventListener('input', updateRange);
elements.end.addEventListener('input', updateRange);
elements.date.addEventListener('change', updateDateContext);
elements.form.addEventListener('submit', analyze);
elements.liveForm.addEventListener('submit', loadLive);
updateRange();
loadData();
