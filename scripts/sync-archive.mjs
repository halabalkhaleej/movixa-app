// Internet Archive public-domain sync: real, playable, licence-recorded films.
// Every item is filtered to a Creative Commons public-domain licence and must expose a real MP4 file.
import fs from 'node:fs/promises';

const UA = 'MovixaCatalogBot/0.1 (build script)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SEARCH = (rows = 120) =>
  'https://archive.org/advancedsearch.php?' +
  new URLSearchParams({
    q: 'collection:feature_films AND mediatype:movies AND licenseurl:*',
    'fl[]': 'identifier',
    rows: String(rows),
    sort: 'downloads desc',
    output: 'json',
  }) +
  '&fl%5B%5D=title&fl%5B%5D=year&fl%5B%5D=licenseurl&fl%5B%5D=downloads&fl%5B%5D=description&fl%5B%5D=subject';

async function getJSON(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!r.ok) throw new Error(String(r.status));
      return await r.json();
    } catch (e) {
      if (i === tries - 1) return null;
      await sleep(500 * (i + 1));
    }
  }
}

const clean = (s = '') =>
  String(s)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const PD = /publicdomain|mark\/1\.0|zero\/1\.0/i;

const search = await getJSON(SEARCH());
const docs = search?.response?.docs ?? [];
console.log('archive candidates:', docs.length);

const catalog = JSON.parse(await fs.readFile('content/catalog.json', 'utf8'));
const existing = new Set(catalog.titles.map((t) => t.id));
const sources = JSON.parse(await fs.readFile('content/archive-sources.json', 'utf8').catch(() => '{}'));

const picked = [];
for (const doc of docs) {
  if (!PD.test(doc.licenseurl || '')) continue;
  if (!doc.year || Number(doc.year) < 1900) continue;
  const id = `ia-${doc.identifier}`;
  if (existing.has(id)) continue;
  if (picked.length >= 30) break;

  const meta = await getJSON(`https://archive.org/metadata/${doc.identifier}`);
  await sleep(120);
  if (!meta?.files) continue;

  const files = meta.files
    .filter((f) => /\.mp4$/i.test(f.name) && Number(f.size || 0) > 15_000_000)
    .sort((a, b) => Number(b.size) - Number(a.size));
  if (!files.length) continue;
  const file = files.find((f) => !/\.ia\.mp4$/i.test(f.name)) || files[0];

  const subjects = Array.isArray(doc.subject) ? doc.subject : doc.subject ? [doc.subject] : [];
  const genres = subjects
    .map((s) => String(s).toLowerCase())
    .filter((s) => ['horror', 'comedy', 'drama', 'action', 'thriller', 'romance', 'animation', 'western', 'mystery', 'sci-fi', 'science fiction', 'adventure', 'crime', 'war', 'fantasy'].includes(s))
    .slice(0, 3)
    .map((s) => (s === 'science fiction' ? 'Sci-Fi' : s[0].toUpperCase() + s.slice(1)));

  const title = clean(doc.title || meta.metadata?.title || doc.identifier);
  const description = clean(doc.description || meta.metadata?.description || '').slice(0, 400);

  picked.push({
    id,
    kind: 'film',
    title,
    titleOriginal: title,
    year: Number(doc.year),
    countries: ['US'],
    language: 'English',
    genres: genres.length ? genres : ['Drama'],
    rating: meta.metadata?.avg_rating ? Math.round(Number(meta.metadata.avg_rating) * 2 * 10) / 10 : null,
    ratingScale: 10,
    popularity: Number(doc.downloads || 0),
    poster: `https://archive.org/services/img/${doc.identifier}`,
    backdrop: null,
    runtime: null,
    synopsis: description,
    source: {
      provider: 'Internet Archive',
      license: 'Public domain (Creative Commons)',
      url: `https://archive.org/details/${doc.identifier}`,
      externalId: doc.identifier,
      imageCredit: 'Internet Archive item artwork',
    },
  });

  sources[id] = {
    url: `https://archive.org/download/${doc.identifier}/${encodeURIComponent(file.name)}`,
    basis: 'public-domain',
    note: `Internet Archive public-domain item (${doc.licenseurl})`,
    file: file.name,
    size: Number(file.size || 0),
  };
}

catalog.titles = [...catalog.titles, ...picked];
await fs.writeFile('content/catalog.json', JSON.stringify(catalog, null, 1));
await fs.writeFile('content/archive-sources.json', JSON.stringify(sources, null, 1));
console.log('added titles:', picked.length, '| total titles:', catalog.titles.length);
console.log(picked.slice(0, 8).map((p) => `${p.title} (${p.year})`).join(' · '));
