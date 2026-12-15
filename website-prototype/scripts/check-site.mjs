import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requiredFiles = ['index.html', 'src/main.js', 'src/analysis.js', 'src/styles.css', 'public/data/ridership.json'];
const missing = requiredFiles.filter((file) => !fs.existsSync(path.join(root, file)));
if (missing.length) throw new Error(`Missing website files: ${missing.join(', ')}`);
const payload = JSON.parse(fs.readFileSync(path.join(root, 'public/data/ridership.json'), 'utf8'));
if (!Array.isArray(payload.rows) || payload.rows.length === 0) throw new Error('public/data/ridership.json contains no rows');
console.log(`Static site check passed: ${payload.rows.length.toLocaleString()} data summaries available.`);
