// Public-domain TV series from the Internet Archive: a real series with real episode files.
// Usage: node scripts/sync-archive-series.mjs "Sherlock Holmes"
import fs from 'node:fs/promises';
import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import { verifySource } from '../lib/sources.ts';

const term = process.argv[2] || 'Sherlock Holmes';
const UA = 'MovixaCatalogBot/0.1';
const PD = /publicdomain|mark\/1\.0|zero\/1\.0/i;

const search =
  'https://archive.org/advancedsearch.php?' +
  new URLSearchParams({ q: `title:(${JSON.stringify(term)}) AND mediatype:movies AND licenseurl:*`, rows: '40', output: 'json' }) +
  '&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=year&fl%5B%5D=licenseurl&fl%5B%5D=downloads';

const docs = (await (await fetch(search, { headers: { 'User-Agent': UA } })).json())?.response?.docs ?? [];
console.log('items found:', docs.length);

const episodes = [];
for (const doc of docs) {
  if (!PD.test(doc.licenseurl ?? '')) continue;
  const meta = await (await fetch(`https://archive.org/metadata/${doc.identifier}`, { headers: { 'User-Agent': UA } })).json();
  const files = (meta?.files ?? [])
    .filter((f) => /\.mp4$/i.test(f.name) && Number(f.size || 0) > 15_000_000)
    .sort((a, b) => Number(b.size) - Number(a.size));
  if (!files.length) continue;
  const file = files.find((f) => !/\.ia\.mp4$/i.test(f.name)) ?? files[0];
  episodes.push({
    identifier: doc.identifier,
    name: String(doc.title ?? meta?.metadata?.title ?? doc.identifier).replace(/\s+/g, ' ').trim(),
    year: doc.year ? Number(doc.year) : null,
    license: doc.licenseurl,
    url: `https://archive.org/download/${doc.identifier}/${encodeURIComponent(file.name)}`,
    runtime: meta?.metadata?.runtime ? Number(String(meta.metadata.runtime).split(':').reduce((a, b) => a * 60 + Number(b), 0)) : null,
    summary: String(meta?.metadata?.description ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300),
  });
  if (episodes.length >= 8) break;
}
console.log('episodes with real files:', episodes.length);
if (episodes.length < 3) {
  console.log('not enough episodes — aborting');
  process.exit(1);
}

const slug = term.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const titleId = `ia-series-${slug}`;
const catalog = JSON.parse(await fs.readFile('content/catalog.json', 'utf8'));
const existing = catalog.titles.find((t) => t.id === titleId);
const poster = `https://archive.org/services/img/${episodes[0].identifier}`;

const title = {
  id: titleId,
  kind: 'series',
  title: term,
  titleOriginal: term,
  year: episodes[0].year ?? null,
  countries: ['US'],
  language: 'English',
  genres: ['Drama', 'Mystery'],
  rating: null,
  ratingScale: 10,
  popularity: 800,
  poster,
  backdrop: null,
  runtime: null,
  synopsis: `مسلسل من الملك العام على الإنترنت أرشيف — ${episodes.length} حلقات بملفات فيديو حقيقية.`,
  source: {
    provider: 'Internet Archive',
    license: 'Public domain (Creative Commons)',
    url: `https://archive.org/details/${episodes[0].identifier}`,
    externalId: episodes[0].identifier,
    imageCredit: 'Internet Archive item artwork',
  },
  seasons: [
    {
      number: 1,
      episodes: episodes.map((e, i) => ({
        number: i + 1,
        name: e.name,
        airdate: null,
        runtime: e.runtime,
        summary: e.summary,
      })),
    },
  ],
  episodes: episodes.length,
};

if (existing) Object.assign(existing, title);
else catalog.titles.push(title);
await fs.writeFile('content/catalog.json', JSON.stringify(catalog, null, 1));

// seed the episode sources through the same verification pipeline
const db = new Database('data/movixa.db');
db.exec(await fs.readFile('db/schema.sql', 'utf8'));
if (!db.prepare('SELECT 1 FROM titles WHERE id = ?').get(titleId)) {
  db.prepare(
    `INSERT INTO titles (id, kind, title, title_original, year, countries, genres, rating, poster, synopsis, provider, license, source_url)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(titleId, 'series', title.title, title.titleOriginal, title.year, JSON.stringify(title.countries), JSON.stringify(title.genres), null, poster, title.synopsis, 'Internet Archive', 'Public domain', title.source.url);
}
db.prepare('INSERT OR REPLACE INTO seasons (id, title_id, number, episode_count) VALUES (?,?,?,?)').run(`${titleId}-s1`, titleId, 1, episodes.length);

const insertEp = db.prepare(
  'INSERT OR REPLACE INTO episodes (id, title_id, season_number, number, name, airdate, runtime, summary) VALUES (?,?,?,?,?,?,?,?)'
);
const insertSrc = db.prepare(
  `INSERT INTO sources (id, title_id, episode_id, kind, url, provider, license_basis, license_note, embed_allowed, status, http_status, content_type, latency_ms, quality, rank, last_error, last_checked_at)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))
   ON CONFLICT(title_id, episode_id, url) DO UPDATE SET status=excluded.status, rank=excluded.rank, quality=excluded.quality, latency_ms=excluded.latency_ms, last_checked_at=datetime('now')`
);

let ok = 0;
for (let i = 0; i < episodes.length; i++) {
  const ep = episodes[i];
  const epId = `${titleId}-s1e${i + 1}`;
  insertEp.run(epId, titleId, 1, i + 1, ep.name, null, ep.runtime, ep.summary);
  const r = await verifySource(ep.url, 'public-domain', `Internet Archive · ${ep.license}`);
  insertSrc.run(crypto.randomUUID(), titleId, epId, r.kind ?? 'mp4', ep.url, 'archive.org', 'public-domain', `Internet Archive · ${ep.license}`, r.embedAllowed ? 1 : 0, r.ok ? 'ok' : 'broken', r.httpStatus ?? null, r.contentType ?? null, r.latencyMs ?? null, r.quality ?? null, r.rank, r.error ?? null);
  if (r.ok) ok++;
  await new Promise((res) => setTimeout(res, 120));
}
console.log('series:', titleId, '| episodes seeded:', ok, '/', episodes.length);
console.log('watch:', `/watch/${titleId}?ep=${titleId}-s1e1`);
