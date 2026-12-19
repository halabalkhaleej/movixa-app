/**
 * Arabic metadata from Wikidata + Arabic Wikipedia (keyless, free, attributed).
 *
 * Arabic Wikipedia text is CC BY-SA 4.0 and Wikidata labels are CC0, so any text taken from here
 * must keep its source link and license next to it in the UI.
 */
import type { MetaQuery, MetaRecord } from './types';

const UA = 'MOVIXA/0.1 (Arabic film catalogue; contact: admin@movixa.local)';

async function json(url: string): Promise<any | null> {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** Arabic Wikipedia article search, then a short plain-text intro. */
async function arabicWikipedia(q: MetaQuery): Promise<MetaRecord | null> {
  const term = `${q.originalTitle || q.title} ${q.year ?? ''} فيلم`.trim();
  const searchUrl =
    'https://ar.wikipedia.org/w/api.php?action=query&format=json&origin=*' +
    `&generator=search&gsrsearch=${encodeURIComponent(term)}&gsrlimit=1` +
    '&prop=extracts|info&exintro=1&explaintext=1&inprop=url&exchars=600';
  const data = await json(searchUrl);
  const pages = data?.query?.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0] as any;
  const overview: string | undefined = page?.extract?.trim();
  if (!overview || overview.length < 40) return null;
  return {
    arTitle: page.title,
    arOverview: overview.replace(/\s+/g, ' ').slice(0, 500),
    source: 'ar-wikipedia',
    sourceUrl: page.fullurl ?? `https://ar.wikipedia.org/wiki/${encodeURIComponent(page.title)}`,
    license: 'CC BY-SA 4.0',
  };
}

/** Wikidata label + description in Arabic for the matching film item. */
async function wikidata(q: MetaQuery): Promise<MetaRecord | null> {
  const search = await json(
    'https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*' +
      `&search=${encodeURIComponent(q.originalTitle || q.title)}&language=en&uselang=en&limit=3&type=item`
  );
  const ids: string[] = (search?.search ?? []).map((s: any) => s.id).filter(Boolean);
  if (!ids.length) return null;
  const ent = await json(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=labels|descriptions|sitelinks&languages=ar&ids=${ids.join('|')}`
  );
  for (const id of ids) {
    const e = ent?.entities?.[id];
    const arTitle: string | undefined = e?.labels?.ar?.value;
    const arOverview: string | undefined = e?.descriptions?.ar?.value;
    const desc = arOverview ?? '';
    const kindOk = /فيلم|مسلسل|مسلسلة|برنامج|عمل/.test(desc);
    const yearInDesc = q.year ? new RegExp(`(^|[^0-9])${q.year}([^0-9]|$)`).test(desc) : true;
    if (arTitle && kindOk && yearInDesc) {
      const arWiki = e?.sitelinks?.arwiki?.title;
      return {
        arTitle,
        arOverview: arOverview && arOverview.length > 25 ? arOverview : undefined,
        source: 'wikidata',
        sourceUrl: arWiki ? `https://ar.wikipedia.org/wiki/${encodeURIComponent(arWiki)}` : `https://www.wikidata.org/wiki/${id}`,
        license: 'CC0',
      };
    }
  }
  return null;
}

/**
 * Only Wikidata fills records automatically: its Arabic label and description are short and
 * structured, and a wrong year or wrong work type rejects the record. Arabic Wikipedia search
 * returns loosely related articles (a 1960s sitcom lookup returned a Sharon Tate biography), so it
 * is never applied automatically.
 */
export async function lookupArabicMeta(q: MetaQuery): Promise<MetaRecord | null> {
  return wikidata(q);
}
