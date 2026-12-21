// Scans public/photos and writes lib/photoManifest.json (see lib/photos.ts).
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const root = new URL('../public/photos', import.meta.url).pathname;
const out = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(jpe?g|webp|png)$/i.test(f)) out.push(relative(root, p)); } };
walk(root);
writeFileSync(new URL('../lib/photoManifest.json', import.meta.url), JSON.stringify({ files: out.sort() }, null, 2) + '\n');
console.log(`${out.length} photo(s) registered`);
