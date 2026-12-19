// Adds real Arabic descriptions from Arabic Wikipedia (CC BY-SA) for Arabic-titled works.
import fs from 'node:fs/promises';

const FILE = 'content/catalog.json';
const UA = 'MovixaCatalogBot/0.1 (build script)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const api = (params) =>
  `https://ar.wikipedia.org/w/api.php?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`;

async function getJSON(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!r.ok) throw new Error(String(r.status));
      return await r.json();
    } catch (e) {
      if (i === tries - 1) return null;
      await sleep(600 * (i + 1));
    }
  }
}

const clean = (s = '') =>
  s
    .replace(/\s+/g, ' ')
    .replace(/==+.*?==+/g, ' ')
    .trim();

function trimTo(text, max = 420) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('،'), cut.lastIndexOf('؟'));
  return (lastStop > 180 ? cut.slice(0, lastStop + 1) : cut).trim() + '…';
}

async function arabicExtract(title, hint) {
  const search = await getJSON(api({ action: 'query', list: 'search', srsearch: `${title} ${hint}`, srlimit: '3' }));
  const hit = search?.query?.search?.[0];
  if (!hit) return null;
  const page = await getJSON(
    api({ action: 'query', prop: 'extracts', exintro: '1', explaintext: '1', redirects: '1', titles: hit.title })
  );
  const pages = page?.query?.pages ? Object.values(page.query.pages) : [];
  const extract = clean(pages[0]?.extract || '');
  if (extract.length < 80) return null;
  return { text: trimTo(extract), page: hit.title };
}

const catalog = JSON.parse(await fs.readFile(FILE, 'utf8'));
let done = 0;
for (const t of catalog.titles) {
  if (t.synopsisAr) continue;
  if (t.kind !== 'series') continue;
  const isArabicTitle = /[\u0600-\u06FF]/.test(t.title);
  if (!isArabicTitle) continue;
  const hint = t.kind === 'series' ? 'مسلسل' : 'فيلم';
  const res = await arabicExtract(t.title, hint);
  await sleep(220);
  if (!res) continue;
  t.synopsisAr = res.text;
  t.synopsisArSource = `https://ar.wikipedia.org/wiki/${encodeURIComponent(res.page.replace(/ /g, '_'))}`;
  done++;
}
await fs.writeFile(FILE, JSON.stringify(catalog, null, 1));
console.log('arabic descriptions added:', done, 'of', catalog.titles.filter((t) => /[\u0600-\u06FF]/.test(t.title)).length);
