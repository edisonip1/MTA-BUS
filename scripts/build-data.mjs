import fs from 'node:fs';
import readline from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputPath = path.join(root, 'data', 'Busfinal.csv');
const outputDir = path.join(root, 'public', 'data');
const outputPath = path.join(outputDir, 'ridership.json');

function parseCsvLine(line) {
  const fields = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    const next = line[index + 1];
    if (character === '"' && quoted && next === '"') {
      field += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === ',' && !quoted) {
      fields.push(field);
      field = '';
    } else {
      field += character;
    }
  }
  fields.push(field);
  return fields;
}

if (!fs.existsSync(inputPath)) {
  throw new Error(`Missing ${inputPath}. Add Busfinal.csv to data/ before building the dataset.`);
}

const input = readline.createInterface({ input: fs.createReadStream(inputPath), crlfDelay: Infinity });
let headers;
const dailyTotals = new Map();
let rowsRead = 0;
let rowsUsed = 0;

for await (const line of input) {
  if (!line.trim()) continue;
  const values = parseCsvLine(line);
  if (!headers) {
    headers = Object.fromEntries(values.map((header, index) => [header.trim(), index]));
    continue;
  }

  rowsRead += 1;
  const route = values[headers.bus_route]?.trim().toUpperCase();
  const day = values[headers.day]?.trim().toLowerCase();
  const date = values[headers.date]?.trim();
  const rawHour = values[headers.hour]?.trim();
  const hour = Number.parseInt(rawHour?.slice(0, 2), 10);
  const ridership = Number.parseFloat(values[headers.ridership]?.replaceAll(',', '').trim());

  if (!route || !day || !date || !Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isFinite(ridership)) {
    continue;
  }

  const key = `${route}\u0000${day}\u0000${date}\u0000${hour}`;
  dailyTotals.set(key, (dailyTotals.get(key) ?? 0) + ridership);
  rowsUsed += 1;
}

const grouped = new Map();
for (const [key, total] of dailyTotals) {
  const [route, day, date, hourText] = key.split('\u0000');
  const groupKey = `${route}\u0000${day}\u0000${hourText}`;
  const group = grouped.get(groupKey) ?? { route, day, hour: Number(hourText), total: 0, dates: 0 };
  group.total += total;
  group.dates += 1;
  grouped.set(groupKey, group);
}

const rows = [...grouped.values()]
  .map(({ route, day, hour, total, dates }) => ({ route, day, hour, average: total / dates, dates }))
  .sort((left, right) => left.route.localeCompare(right.route) || left.day.localeCompare(right.day) || left.hour - right.hour);

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify({ generatedAt: new Date().toISOString(), rows }));
console.log(`Built ${rows.length.toLocaleString()} route/day/hour summaries from ${rowsUsed.toLocaleString()} valid rows (${rowsRead.toLocaleString()} data rows read).`);
