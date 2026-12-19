// Dumps the source table to content/sources.json so the static build can serve the player without a server.
import fs from 'node:fs/promises';
import Database from 'better-sqlite3';

const db = new Database('data/movixa.db');
const rows = db.prepare(
  `SELECT title_id, episode_id, kind, url, quality, provider, license_basis, rank, role
   FROM sources WHERE enabled = 1 AND check_status = 'ok' ORDER BY CASE role WHEN 'primary' THEN 0 ELSE 1 END, rank DESC`
).all();

const out = {};
for (const r of rows) {
  const t = (out[r.title_id] ||= { title: [], episodes: {} });
  const item = { id: `${r.title_id}:${r.episode_id ?? 'main'}:${r.url.slice(-24)}`, kind: r.kind, url: r.url, quality: r.quality, provider: r.provider, license_basis: r.license_basis };
  if (r.episode_id) (t.episodes[r.episode_id] ||= []).push(item);
  else t.title.push(item);
}
await fs.writeFile('content/sources.json', JSON.stringify(out, null, 1));
console.log('titles with sources:', Object.keys(out).length, '| sources:', rows.length);
