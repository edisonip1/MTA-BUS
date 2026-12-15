export const DAY_ORDER = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function normalizeRoute(value) {
  return String(value ?? '').trim().toUpperCase();
}

export function normalizeDay(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function formatHour(hour) {
  const numericHour = Number(hour);
  const suffix = numericHour < 12 ? 'AM' : 'PM';
  return `${numericHour % 12 || 12} ${suffix}`;
}

export function getAvailableRoutes(rows) {
  return [...new Set(rows.map((row) => normalizeRoute(row.route)).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function getAverageRidershipByHour(rows, route, day) {
  const targetRoute = normalizeRoute(route);
  const targetDay = normalizeDay(day);
  return rows
    .filter((row) => normalizeRoute(row.route) === targetRoute && normalizeDay(row.day) === targetDay)
    .map((row) => ({ hour: Number(row.hour), average: Number(row.average), dates: Number(row.dates ?? 0) }))
    .filter((row) => Number.isInteger(row.hour) && Number.isFinite(row.average))
    .sort((a, b) => a.hour - b.hour);
}

export function getWindowedHourlyData(hourlyData, startHour, endHour) {
  return hourlyData.filter(({ hour }) => hour >= startHour && hour <= endHour);
}

export function getLowestRidershipHours(hourlyData) {
  if (!hourlyData.length) return { minimum: null, hours: [] };
  const minimum = Math.min(...hourlyData.map(({ average }) => average));
  return { minimum, hours: hourlyData.filter(({ average }) => average === minimum).map(({ hour }) => hour) };
}

export function formatNumber(value) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(Math.round(value));
}
