import { checkPolicy, normalizeUrl } from '@/lib/sources';
import { resolvePlayable } from '@/lib/urls';
import type { ProviderAdapter, ProviderHit } from './index';

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9\u0600-\u06FF ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Internet Archive: public-domain films and public-domain TV episodes. */
export const internetArchive: ProviderAdapter = {
  id: 'archive.org',
  label: 'الإنترنت أرشيف',
  async search(title, year) {
    const q = `title:(${JSON.stringify(title)}) AND mediatype:movies AND licenseurl:*`;
    const url =
      'https://archive.org/advancedsearch.php?' +
      new URLSearchParams({ q, rows: '8', output: 'json' }) +
      '&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=year&fl%5B%5D=licenseurl';
    const res = await fetch(url, { headers: { 'User-Agent': 'MovixaDiscovery/0.1' } }).catch(() => null);
    if (!res?.ok) return [];
    const docs = ((await res.json())?.response?.docs ?? []) as {
      identifier: string;
      title?: string;
      year?: string;
      licenseurl?: string;
    }[];

    const wanted = norm(title);
    const hits: ProviderHit[] = [];
    for (const doc of docs) {
      if (!/publicdomain|mark\/1\.0|zero\/1\.0/i.test(doc.licenseurl ?? '')) continue;
      const candidate = norm(String(doc.title ?? ''));
      const wantedWords = wanted.split(' ').length;
      const candWords = candidate.split(' ').length;
      const exact = candidate === wanted;
      // A loose substring match attached the wrong film to a page in testing ("The General" pulled a
      // short called "Medal for the General" and a congressional hearing). Require the whole title as
      // a phrase and no more than two extra words, and demand the year unless the title is exact.
      const phrase = (` ${candidate} `).includes(` ${wanted} `) && candWords <= wantedWords + 2;
      if (!exact && !phrase) continue;
      const docYear = doc.year ? Number(doc.year) : null;
      const yearMatch = year ? (docYear !== null ? Math.abs(docYear - year) <= 1 : exact) : true;
      if (!yearMatch) continue;
      const confidence = (exact ? 0.6 : 0.4) + (docYear !== null && year ? 0.3 : 0);
      if (confidence < 0.5) continue;

      const pageUrl = `https://archive.org/details/${doc.identifier}`;
      if (!checkPolicy(pageUrl, 'public-domain').allowed) continue;
      const resolved = await resolvePlayable(pageUrl);
      if (!resolved) continue;

      hits.push({
        provider: 'archive.org',
        pageUrl,
        playUrl: normalizeUrl(resolved.url),
        kind: resolved.kind,
        basis: 'public-domain',
        license: doc.licenseurl ?? 'public domain',
        confidence,
      });
    }
    return hits;
  },
};
