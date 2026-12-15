import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function loadLocalEnv() {
  const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*["']?(.*?)["']?\s*$/i);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
}

loadLocalEnv();

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portArgumentIndex = process.argv.indexOf('--port');
const port = Number(portArgumentIndex >= 0 ? process.argv[portArgumentIndex + 1] : 4173) || 4173;
const mimeTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

function first(value) {
  if (Array.isArray(value)) return first(value[0]);
  if (value && typeof value === 'object' && 'value' in value) return value.value;
  return value;
}

function findArrays(value, key, matches = []) {
  if (!value || typeof value !== 'object') return matches;
  for (const [name, child] of Object.entries(value)) {
    if (name === key) matches.push(...(Array.isArray(child) ? child : [child]));
    else findArrays(child, key, matches);
  }
  return matches;
}

function text(value) { return first(value) ?? ''; }

function vehicleFromActivity(activity) {
  const journey = first(activity.MonitoredVehicleJourney) ?? {};
  const location = first(journey.VehicleLocation) ?? {};
  const call = first(journey.MonitoredCall) ?? {};
  return {
    vehicleId: text(journey.VehicleRef).replace(/^MTA (NYCT|MTABC)_/, ''),
    route: text(journey.PublishedLineName) || text(journey.LineRef),
    direction: text(journey.DirectionRef),
    destination: text(journey.DestinationName),
    latitude: Number(text(location.Latitude)),
    longitude: Number(text(location.Longitude)),
    recordedAt: text(activity.RecordedAtTime),
    nextStop: text(call.StopPointRef),
    occupancy: text(journey.Occupancy),
    progress: text(journey.ProgressStatus) || text(journey.ProgressRate)
  };
}

function arrivalFromVisit(visit) {
  const journey = first(visit.MonitoredVehicleJourney) ?? {};
  const call = first(journey.MonitoredCall) ?? {};
  const expected = text(call.ExpectedArrivalTime) || text(call.ExpectedDepartureTime);
  return {
    vehicleId: text(journey.VehicleRef).replace(/^MTA (NYCT|MTABC)_/, ''),
    route: text(journey.PublishedLineName) || text(journey.LineRef),
    destination: text(journey.DestinationName),
    expectedArrival: expected,
    presentableDistance: text(call.Extensions?.Distances?.PresentableDistance),
    stopsAway: text(call.Extensions?.Distances?.StopsFromCall),
    recordedAt: text(visit.RecordedAtTime)
  };
}

function routeRef(route) { return `MTA NYCT_${route}`; }

async function fetchMta(endpoint, params) {
  const key = process.env.MTA_BUS_TIME_API_KEY;
  if (!key) throw new Error('Missing MTA_BUS_TIME_API_KEY. Add it to website-prototype/.env.local.');
  const url = new URL(`https://bustime.mta.info/api/siri/${endpoint}.json`);
  url.search = new URLSearchParams({ key, version: '2', OperatorRef: 'MTA', ...params });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`MTA returned HTTP ${response.status}`);
  return response.json();
}

async function liveData(requestUrl) {
  const query = new URL(requestUrl, `http://localhost:${port}`);
  const route = String(query.searchParams.get('route') ?? '').trim().toUpperCase();
  const stop = String(query.searchParams.get('stop') ?? '').trim();
  if (!/^[A-Z0-9]+$/.test(route)) throw new Error('A valid route is required.');
  if (!/^\d+$/.test(stop)) throw new Error('A numeric MTA stop ID is required.');
  const [vehiclesPayload, arrivalsPayload] = await Promise.all([
    fetchMta('vehicle-monitoring', { LineRef: routeRef(route), VehicleMonitoringDetailLevel: 'minimum' }),
    fetchMta('stop-monitoring', { MonitoringRef: stop, LineRef: routeRef(route), StopMonitoringDetailLevel: 'minimum' })
  ]);
  return {
    fetchedAt: new Date().toISOString(), route, stop,
    vehicles: findArrays(vehiclesPayload, 'VehicleActivity').map(vehicleFromActivity).filter((vehicle) => Number.isFinite(vehicle.latitude) && Number.isFinite(vehicle.longitude)),
    arrivals: findArrays(arrivalsPayload, 'MonitoredStopVisit').map(arrivalFromVisit).filter((arrival) => arrival.expectedArrival || arrival.destination)
  };
}

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const requested = decoded === '/' ? '/index.html' : decoded;
  const base = requested.startsWith('/data/') ? path.join(root, 'public') : root;
  const resolved = path.resolve(base, `.${requested}`);
  return resolved.startsWith(base) ? resolved : null;
}

const server = http.createServer((request, response) => {
  if (request.url?.startsWith('/api/live')) {
    liveData(request.url).then((data) => sendJson(response, 200, data)).catch((error) => sendJson(response, 502, { error: error.message }));
    return;
  }
  const filePath = safePath(request.url ?? '/');
  if (!filePath) { response.writeHead(403); response.end('Forbidden'); return; }
  fs.stat(filePath, (error, stats) => {
    const fallback = path.join(root, 'index.html');
    const target = !error && stats.isFile() ? filePath : fallback;
    fs.readFile(target, (readError, content) => {
      if (readError) { response.writeHead(404); response.end('Not found'); return; }
      response.writeHead(200, { 'Content-Type': mimeTypes[path.extname(target)] ?? 'application/octet-stream' });
      response.end(content);
    });
  });
});

server.listen(port, () => console.log(`Bus Flow is running at http://localhost:${port}`));
