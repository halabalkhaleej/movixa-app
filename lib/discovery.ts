/**
 * Discovery runner. Providers live in lib/providers (one adapter per permitted source);
 * this module resolves each hit to a playable URL, verifies it, de-duplicates and ranks.
 */
import { verifySource, normalizeUrl, type LicenseBasis, type VerifyResult } from './sources';
import { registry } from './providers';

export type { UrlKind } from './urls';
export { classifyUrl, resolvePlayable } from './urls';

export type DiscoveryCandidate = {
  provider: string;
  pageUrl: string;
  playUrl: string;
  kind: 'media' | 'embed';
  basis: LicenseBasis;
  license: string;
  confidence: number;
  verify: VerifyResult;
};

/** Finds playable sources for a work across every registered provider, inside the allowlist. */
export async function discover(title: string, year?: number | null): Promise<DiscoveryCandidate[]> {
  const hits = (await Promise.all(registry.map((a) => a.search(title, year).catch(() => [])))).flat();
  const out: DiscoveryCandidate[] = [];
  for (const hit of hits) {
    const playUrl = normalizeUrl(hit.playUrl);
    const verify = await verifySource(playUrl, hit.basis, `${hit.provider} · ${hit.license}`);
    out.push({ ...hit, playUrl, verify });
  }
  const seen = new Set<string>();
  const unique = out.filter((c) => {
    const key = normalizeUrl(c.playUrl);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return unique.sort((a, b) => b.confidence - a.confidence || b.verify.rank - a.verify.rank);
}

/** Kept for the admin action's import path. */
export const discoverInternetArchive = (title: string, year?: number | null) =>
  discover(title, year).then((list) => list.filter((c) => c.provider === 'archive.org'));
