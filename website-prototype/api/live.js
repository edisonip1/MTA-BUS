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
  if (!key) throw new Error('Live data is not configured on this deployment.');
  const url = new URL(`https://bustime.mta.info/api/siri/${endpoint}.json`);
  url.search = new URLSearchParams({ key, version: '2', OperatorRef: 'MTA', ...params });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`MTA returned HTTP ${response.status}`);
  return response.json();
}

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const route = String(request.query?.route ?? '').trim().toUpperCase();
  const stop = String(request.query?.stop ?? '').trim();
  if (!/^[A-Z0-9]+$/.test(route)) {
    response.status(400).json({ error: 'A valid route is required.' });
    return;
  }
  if (!/^\d+$/.test(stop)) {
    response.status(400).json({ error: 'A numeric MTA stop ID is required.' });
    return;
  }

  try {
    const [vehiclesPayload, arrivalsPayload] = await Promise.all([
      fetchMta('vehicle-monitoring', { LineRef: routeRef(route), VehicleMonitoringDetailLevel: 'minimum' }),
      fetchMta('stop-monitoring', { MonitoringRef: stop, LineRef: routeRef(route), StopMonitoringDetailLevel: 'minimum' })
    ]);
    response.setHeader('Cache-Control', 'no-store');
    response.status(200).json({
      fetchedAt: new Date().toISOString(),
      route,
      stop,
      vehicles: findArrays(vehiclesPayload, 'VehicleActivity')
        .map(vehicleFromActivity)
        .filter((vehicle) => Number.isFinite(vehicle.latitude) && Number.isFinite(vehicle.longitude)),
      arrivals: findArrays(arrivalsPayload, 'MonitoredStopVisit')
        .map(arrivalFromVisit)
        .filter((arrival) => arrival.expectedArrival || arrival.destination)
    });
  } catch (error) {
    response.status(502).json({ error: error.message || 'The MTA live feed could not be reached.' });
  }
}
