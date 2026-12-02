// Prints the size of every built file (raw and gzipped). Run after `npm run build`:
//   npm run size
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const dir = 'dist/assets';
let initial = 0;
const html = readFileSync('dist/index.html', 'utf8');
const rows = readdirSync(dir)
  .filter((f) => /\.(js|css)$/.test(f))
  .map((f) => {
    const buf = readFileSync(join(dir, f));
    const gz = gzipSync(buf).length;
    const isInitial = html.includes(f);
    if (isInitial) initial += gz;
    return { file: f, raw: statSync(join(dir, f)).size, gz, isInitial };
  })
  .sort((a, b) => b.gz - a.gz);
const kb = (n) => (n / 1024).toFixed(1).padStart(7) + ' KB';
for (const r of rows) console.log(`${r.isInitial ? '★' : ' '} ${r.file.padEnd(45)} ${kb(r.raw)} raw ${kb(r.gz)} gzip`);
console.log(`\n★ = loaded on first visit. Initial download ≈ ${kb(initial).trim()} gzipped.`);
