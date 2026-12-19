/**
 * Provider adapters. One adapter per permitted source; the registry is the only place a new
 * provider is added. The player, the watch page and the admin panel never learn a provider's name.
 */
import type { LicenseBasis } from '@/lib/sources';
import { internetArchive } from './archive';

export type ProviderHit = {
  provider: string;
  pageUrl: string;
  playUrl: string;
  kind: 'media' | 'embed';
  basis: LicenseBasis;
  license: string;
  confidence: number;
};

export type ProviderAdapter = {
  id: string;
  label: string;
  /** Search this provider for a work. Must stay inside the provider's own terms. */
  search(title: string, year?: number | null): Promise<ProviderHit[]>;
};

export const registry: ProviderAdapter[] = [internetArchive];

export const providerById = (id: string) => registry.find((p) => p.id === id);

/** Runs every registered adapter and merges the hits, best confidence first. */
export async function discoverAll(title: string, year?: number | null): Promise<ProviderHit[]> {
  const results = await Promise.all(
    registry.map(async (adapter) => {
      try {
        return await adapter.search(title, year);
      } catch {
        return [] as ProviderHit[];
      }
    })
  );
  return results.flat().sort((a, b) => b.confidence - a.confidence);
}
