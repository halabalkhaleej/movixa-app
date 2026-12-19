// Cleans provider episode names and converts runtime seconds to minutes.
import fs from 'node:fs/promises';
import Database from 'better-sqlite3';

const catalog = JSON.parse(await fs.readFile('content/catalog.json', 'utf8'));

function cleanName(raw, seriesTitle, epNo) {
  let s = String(raw || '').trim();
  if (!s) return null;
  // drop the series name prefix
  if (seriesTitle) {
    const idx = s.toLowerCase().indexOf(String(seriesTitle).toLowerCase());
    if (idx === 0) s = s.slice(seriesTitle.length);
  }
  // drop "Ep. 1x05", "Episode 12", trailing bare numbers, leading/trailing separators
  s = s.replace(/\bEp(?:isode)?\.?\s*\d+(?:x\d+)?\b/gi, ' ')
       .replace(/\b\d+x\d+\b/g, ' ')
       .replace(/\s*[-–—]\s*\d{1,4}\s*$/g, ' ')
       .replace(/^[\s\-–—:,.]+|[\s\-–—:,.]+$/g, ' ')
       .replace(/\s+/g, ' ')
       .trim();
  if (!s || /^\d+$/.test(s)) return null;
  return s;
}

let fixedNames = 0;
let fixedRuntime = 0;
for (const t of catalog.titles) {
  if (!t.seasons) continue;
  for (const s of t.seasons) {
    for (const e of s.episodes) {
      const cleaned = cleanName(e.name, t.title, e.number);
      if (cleaned !== e.name) { e.name = cleaned; fixedNames++; }
      if (e.runtime && e.runtime > 300) { e.runtime = Math.round(e.runtime / 60); fixedRuntime++; }
    }
  }
}
await fs.writeFile('content/catalog.json', JSON.stringify(catalog, null, 1));
console.log('names cleaned:', fixedNames, 'runtimes converted:', fixedRuntime);

const db = new Database('data/movixa.db');
const upd = db.prepare('UPDATE episodes SET name = ?, runtime = ? WHERE id = ?');
for (const t of catalog.titles) {
  if (!t.seasons) continue;
  for (const s of t.seasons) {
    for (const e of s.episodes) {
      upd.run(e.name ?? null, e.runtime ?? null, `${t.id}-s${s.number}e${e.number}`);
    }
  }
}
console.log('db updated');
