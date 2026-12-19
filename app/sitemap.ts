import type { MetadataRoute } from 'next';
import { allTitles } from '@/lib/catalog';
import { site } from '@/lib/brand';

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
  return [...pages, ...titles];
}
