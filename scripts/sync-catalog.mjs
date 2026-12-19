// Builds content/catalog.json from real, licensed, keyless sources.
// Series: TVMaze (CC BY-SA 4.0) · Anime: AniList public API · Films: Wikidata (CC0) + Wikimedia Commons posters.
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve('content/catalog.json');
const MEDIA = path.resolve('public/media');
const UA = 'MovixaCatalogBot/0.1 (build script; contact: dev@movixa.example)';
const log = (...a) => console.log(...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!r.ok) throw new Error(`${r.status}`);
      return await r.json();
    } catch (e) {
      if (i === tries - 1) {
        log('  ! failed', url.slice(0, 90), e.message);
        return null;
      }
      await sleep(700 * (i + 1));
    }
  }
}

async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++;
        try {
          out[k] = await fn(items[k]);
        } catch {
          out[k] = null;
        }
      }
    })
  );
  return out;
}

const stripHtml = (s = '') =>
  s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '');
const slug = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'title';

/* ---------- 1. TVMaze ---------- */
const AR_SERIES = [
  ['الاختيار', 'The Choice'],
  ['الهيبة', 'Al Hayba'],
  ['الجسر', 'The Bridge'],
  ['حجر جهنم', 'Hagar Gohanam: Black Widows'],
  ['رحيم', 'Rahem'],
  ['أبو عمر المصري', 'Abo Omar El-Masry'],
  ['هذا المساء', 'Haza Al Massa'],
  ['لام شمسية', 'Lam Shamsia'],
  ['الآنسة فرح', 'El Anesa Farah'],
  ['جزيرة غمام', 'Jazeerat Ghamam'],
  ['تحت الوصاية', 'Under Guardianship'],
  ['العتاولة', 'El Atawla'],
  ['جعفر العمدة', 'Gaafar El Omda'],
  ['باب الحارة', 'Bab Al Hara'],
  ['بطلوع الروح', 'Be Toloo El Rouh'],
  ['المداح', 'Al Maddah'],
  ['موسى', 'Mousa'],
  ['لعبة نيوتن', "Newton's Cradle"],
  ['في كل أسبوع يوم جمعة', 'Every Week Has a Friday'],
  ['خيانة عهد', 'Broken Promises'],
  ['الوصية', 'El-Wasseya'],
  ['أفراح القبة', 'Afrah Al-Qoba'],
  ['جودر', 'Gawdar'],
  ['الحشاشين', 'El Hashaashun'],
];

async function tvmaze() {
  const shows = new Map();
  const pages = Array.from({ length: 42 }, (_, i) => i);
  const chunk = await pool(pages, 8, (p) => getJSON(`https://api.tvmaze.com/shows?page=${p}`));
  for (const list of chunk) for (const s of list || []) shows.set(s.id, s);
  log('tvmaze catalogue:', shows.size);

  const arHits = await pool(AR_SERIES, 4, ([ar]) =>
    getJSON(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(ar)}`)
  );
  const arabic = [];
  arHits.forEach((list, idx) => {
    const [ar, en] = AR_SERIES[idx];
    const hit = (list || [])
      .map((r) => r.show)
      .find((s) => s && s.language === 'Arabic' && norm(s.name) === norm(en));
    if (hit) arabic.push({ show: hit, ar });
  });
  log('tvmaze arabic matched:', arabic.length);

  const map = (s, arTitle) => ({
    id: `tvmaze-${s.id}`,
    kind: 'series',
    title: arTitle || s.name,
    titleOriginal: s.name,
    year: s.premiered ? Number(s.premiered.slice(0, 4)) : null,
    premiered: s.premiered || null,
    countries: [s.network?.country?.code || s.webChannel?.country?.code || ''].filter(Boolean),
    language: s.language || null,
    genres: s.genres || [],
    rating: s.rating?.average ?? null,
    ratingScale: 10,
    popularity: s.weight ?? 0,
    poster: s.image?.original || s.image?.medium || null,
    backdrop: null,
    runtime: s.averageRuntime || s.runtime || null,
    status: s.status || null,
    network: s.network?.name || s.webChannel?.name || null,
    synopsis: stripHtml(s.summary || ''),
    source: { provider: 'TVMaze', license: 'CC BY-SA 4.0', url: s.url, externalId: String(s.id) },
  });

  const ar = arabic.map(({ show, ar: arTitle }) => map(show, arTitle)).filter((t) => t.poster);
  const all = [...shows.values()].map((s) => map(s)).filter((t) => t.poster && t.year);
  const foreign = all
    .filter((t) => t.rating >= 8 && t.year >= 2014)
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, 34);
  log('tvmaze: arabic', ar.length, 'foreign', foreign.length);
  return { ar, foreign };
}

/* ---------- 2. AniList ---------- */
async function anilist() {
  const query = `query ($page:Int,$perPage:Int,$format:MediaFormat,$sort:[MediaSort]) {
    Page(page:$page, perPage:$perPage) {
      media(type:ANIME, format:$format, sort:$sort, isAdult:false) {
        id title { romaji english native } description(asHtml:false)
        coverImage { extraLarge } bannerImage startDate { year } averageScore popularity
        genres episodes duration studios(isMain:true){nodes{name}} countryOfOrigin
      }
    }
  }`;
  async function page(format, perPage) {
    const r = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
      body: JSON.stringify({ query, variables: { page: 1, perPage, format, sort: ['POPULARITY_DESC'] } }),
    });
    if (!r.ok) {
      log('  ! anilist', r.status);
      return [];
    }
    const j = await r.json();
    return j?.data?.Page?.media || [];
  }
  const movies = await page('MOVIE', 36);
  await sleep(800);
  const tv = await page('TV', 26);
  const map = (m, kind) => ({
    id: `anilist-${m.id}`,
    kind,
    title: m.title.english || m.title.romaji,
    titleOriginal: m.title.native || m.title.romaji,
    year: m.startDate?.year ?? null,
    countries: [m.countryOfOrigin || 'JP'],
    language: 'Japanese',
    genres: m.genres || [],
    rating: m.averageScore ? Math.round(m.averageScore) / 10 : null,
    ratingScale: 10,
    popularity: m.popularity ?? 0,
    poster: m.coverImage?.extraLarge || null,
    backdrop: m.bannerImage || null,
    runtime: m.duration || null,
    episodes: m.episodes || null,
    status: null,
    network: m.studios?.nodes?.[0]?.name || null,
    synopsis: stripHtml(m.description || ''),
    source: { provider: 'AniList', license: 'AniList public API', url: `https://anilist.co/anime/${m.id}`, externalId: String(m.id) },
  });
  const out = [...movies.map((m) => map(m, 'film')), ...tv.map((m) => map(m, 'series'))].filter((t) => t.poster);
  log('anilist:', out.length);
  return out;
}

/* ---------- 3. Wikidata films ---------- */
async function sparql(q) {
  const r = await fetch('https://qlever.dev/api/wikidata?query=' + encodeURIComponent(q), {
    headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' },
  });
  if (!r.ok) {
    log('  ! sparql', r.status, (await r.text()).slice(0, 200));
    return [];
  }
  return (await r.json()).results.bindings;
}

async function wikidataFilms() {
  const q = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
SELECT ?f ?arLabel ?enLabel ?year ?img ?countryLabel ?directorLabel ?genreLabel WHERE {
  ?f wdt:P31 wd:Q11424 ; wdt:P495 ?country ; wdt:P577 ?date ; wdt:P18 ?img .
  VALUES ?country { wd:Q79 wd:Q851 wd:Q878 wd:Q842 wd:Q817 wd:Q822 wd:Q801 wd:Q1028 wd:Q948 wd:Q858 wd:Q810 wd:Q796 }
  OPTIONAL { ?f wdt:P57 ?director . ?director rdfs:label ?directorLabel FILTER(lang(?directorLabel)="en") }
  OPTIONAL { ?f wdt:P136 ?genre . ?genre rdfs:label ?genreLabel FILTER(lang(?genreLabel)="en") }
  OPTIONAL { ?f rdfs:label ?arLabel FILTER(lang(?arLabel)="ar") }
  OPTIONAL { ?f rdfs:label ?enLabel FILTER(lang(?enLabel)="en") }
  BIND(YEAR(?date) AS ?year)
  ?country rdfs:label ?countryLabel FILTER(lang(?countryLabel)="en")
} LIMIT 3000`;
  const rows = await sparql(q);
  const films = new Map();
  for (const b of rows) {
    const id = b.f.value.split('/').pop();
    if (!films.has(id))
      films.set(id, { id, ar: null, en: null, year: null, img: null, countries: new Set(), directors: new Set(), genres: new Set() });
    const f = films.get(id);
    if (b.arLabel) f.ar = b.arLabel.value;
    if (b.enLabel) f.en = b.enLabel.value;
    if (b.year) f.year = Number(b.year.value);
    f.img = b.img.value;
    if (b.countryLabel) f.countries.add(b.countryLabel.value);
    if (b.directorLabel) f.directors.add(b.directorLabel.value);
    if (b.genreLabel) f.genres.add(b.genreLabel.value);
  }
  log('wikidata films with image:', films.size);
  return [...films.values()].filter((f) => f.year && (f.ar || f.en));
}

/* ---------- download ---------- */
async function download(url, dest) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 2500) return null;
    await fs.writeFile(dest, buf);
    return `/media/${path.basename(dest)}`;
  } catch {
    return null;
  }
}

/* ---------- main ---------- */
await fs.mkdir(MEDIA, { recursive: true });
const tv = await tvmaze();
const ani = await anilist();
const wd = await wikidataFilms();

const picks = [...tv.ar, ...tv.foreign, ...ani];
log('downloading posters:', picks.length);
await pool(picks, 8, async (t) => download(t.poster, path.join(MEDIA, `${slug(t.id)}.jpg`)).then((l) => l && (t.posterLocal = l)));
const withPoster = picks.filter((t) => t.posterLocal);
log('series/anime posters ok:', withPoster.length, '/', picks.length);

// Wikimedia Commons rate-limits hard: download one at a time with a pause.
const films = [];
for (const f of wd.slice(0, 140)) {
  const url = f.img.includes('Special:FilePath')
    ? f.img + (f.img.includes('?') ? '&' : '?') + 'width=600'
    : f.img;
  let local = await download(url, path.join(MEDIA, `${slug('wd-' + f.id)}.jpg`));
  if (!local) {
    await sleep(1500);
    local = await download(url, path.join(MEDIA, `${slug('wd-' + f.id)}.jpg`));
  }
  if (!local) { await sleep(400); continue; }
  await sleep(400);
  films.push({
    id: `wikidata-${f.id}`,
    kind: 'film',
    title: f.ar || f.en,
    titleOriginal: f.en || f.ar,
    year: f.year,
    countries: [...f.countries],
    language: 'Arabic',
    genres: [...f.genres].slice(0, 4),
    rating: null,
    ratingScale: 10,
    popularity: 0,
    poster: local,
    posterLocal: local,
    backdrop: null,
    runtime: null,
    directors: [...f.directors].slice(0, 2),
    synopsis: '',
    source: {
      provider: 'Wikidata',
      license: 'CC0',
      url: `https://www.wikidata.org/wiki/${f.id}`,
      externalId: f.id,
      imageCredit: 'Wikimedia Commons (free licence, per file)',
    },
  });
}
log('films with posters:', films.length);

// real season/episode lists for the Arabic series (TVMaze episodes endpoint)
await pool(tv.ar, 4, async (t) => {
  const eps = await getJSON(`https://api.tvmaze.com/shows/${t.source.externalId}/episodes`);
  if (!Array.isArray(eps)) return null;
  const seasons = new Map();
  for (const e of eps) {
    if (!seasons.has(e.season)) seasons.set(e.season, []);
    seasons.get(e.season).push({
      number: e.number,
      name: e.name,
      airdate: e.airdate,
      runtime: e.runtime,
      summary: stripHtml(e.summary || ''),
    });
  }
  t.seasons = [...seasons.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([number, episodes]) => ({ number, episodes: episodes.filter((e) => e.number) }));
  t.episodes = eps.length;
  return t.seasons.length;
});
log('arabic series with episode lists:', tv.ar.filter((t) => t.seasons?.length).length);

const catalog = {
  generatedAt: new Date().toISOString(),
  attribution: [
    { name: 'TVMaze', license: 'CC BY-SA 4.0', url: 'https://www.tvmaze.com' },
    { name: 'AniList', license: 'AniList public API', url: 'https://anilist.co' },
    { name: 'Wikidata', license: 'CC0', url: 'https://www.wikidata.org' },
    { name: 'Wikimedia Commons', license: 'free licences, per file', url: 'https://commons.wikimedia.org' },
  ],
  titles: [...withPoster, ...films],
};
await fs.mkdir(path.dirname(OUT), { recursive: true });
await fs.writeFile(OUT, JSON.stringify(catalog, null, 1));
log('WROTE', OUT, 'titles:', catalog.titles.length);
