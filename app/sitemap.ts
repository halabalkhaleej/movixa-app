import type { MetadataRoute } from 'next';
import { allTitles } from '@/lib/catalog';
import { site } from '@/lib/brand';
import { db } from '@/lib/db';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${site.url}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${site.url}/search`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${site.url}/search?kind=film`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${site.url}/search?kind=series`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
  ];
  const titles = allTitles.map((t) => ({
    url: `${site.url}/title/${t.id}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));
  // Watch pages are the pages search engines should index for playback, so list every work that
  // actually has a licensed source. A work with no source has no watch page worth advertising.
  let playable: { title_id: string }[] = [];
  try {
    playable = db()
      .prepare("SELECT DISTINCT title_id FROM sources WHERE enabled = 1 AND status = 'ok'")
      .all() as { title_id: string }[];
  } catch {
    playable = [];
  }
  const watch = playable.map((r) => ({
    url: `${site.url}/watch/${r.title_id}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));
  return [...pages, ...watch, ...titles];
}
