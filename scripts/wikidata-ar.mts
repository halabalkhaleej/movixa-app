import fs from 'node:fs';
import catalog from '../content/catalog.json' with { type: 'json' };
import { lookupArabicMeta } from '../lib/metadata/wikipedia';

type T = { id: string; title: string; titleOriginal?: string; year?: number; kind: string };
const titles = (catalog as { titles: T[] }).titles;
const needsArabic = titles.filter((t) => !/[\u0600-\u06FF]/.test(t.title));

const accepted: Record<string, { arTitle: string; arOverview?: string; sourceUrl: string; license: string; original: string }> = {};
const rejected: { id: string; title: string; year?: number }[] = [];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let i = 0;
for (const t of needsArabic) {
  i++;
  await sleep(400);
  const r = await lookupArabicMeta({
    title: t.title,
    originalTitle: t.titleOriginal ?? t.title,
    year: t.year,
    kind: t.kind === 'series' ? 'series' : 'movie',
  });
  if (r?.arTitle && /[\u0600-\u06FF]/.test(r.arTitle) && r.arTitle.trim().toLowerCase() !== t.title.trim().toLowerCase()) {
    accepted[t.id] = { arTitle: r.arTitle.trim(), arOverview: r.arOverview, sourceUrl: r.sourceUrl, license: r.license, original: t.title };
  } else {
    rejected.push({ id: t.id, title: t.title, year: t.year });
  }
}

fs.writeFileSync('content/meta-ar.json', JSON.stringify(accepted, null, 2));
console.log(JSON.stringify({ needsArabic: needsArabic.length, accepted: Object.keys(accepted).length, rejected: rejected.length }));
for (const [id, v] of Object.entries(accepted).slice(0, 8)) console.log(`${id} | ${v.original} -> ${v.arTitle}`);
console.log('rejected sample:', rejected.slice(0, 6).map((r) => `${r.title} (${r.year ?? '?'})`).join(', '));
