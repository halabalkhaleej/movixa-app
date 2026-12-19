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
      const titleMatch = candidate === wanted || candidate.includes(wanted) || wanted.includes(candidate);
      if (!titleMatch) continue;
      const yearMatch = !year || !doc.year || Math.abs(Number(doc.year) - year) <= 1;
      const confidence = (candidate === wanted ? 0.6 : 0.4) + (yearMatch ? 0.3 : 0) + (doc.year && year ? 0.1 : 0);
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
