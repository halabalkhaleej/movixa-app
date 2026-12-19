import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import WatchClient, { type WatchData } from '@/components/WatchClient';
import { getTitle, poster } from '@/lib/catalog';
import { asset } from '@/lib/asset';
import sourcesJson from '@/content/sources.json';
import type { PlaySource } from '@/components/Player';

export const dynamicParams = false;

type Props = { params: Promise<{ id: string }> };

const sources = sourcesJson as Record<string, { title: PlaySource[]; episodes: Record<string, PlaySource[]> }>;

export function generateStaticParams() {
  return Object.keys(sources).map((id) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const t = getTitle(id);
  return { title: t ? `مشاهدة ${t.title}` : 'مشاهدة', robots: { index: false, follow: true } };
}

export default async function WatchPage({ params }: Props) {
  const { id } = await params;
  const t = getTitle(id);
  const entry = sources[id];
  if (!t || !entry) notFound();

  const data: WatchData = {
    titleId: t.id,
    poster: asset(poster(t)),
    titleName: t.title,
    year: t.year,
    sources: entry,
    episodes: (t.seasons ?? []).flatMap((s) =>
      s.episodes.map((e) => ({
        id: `${t.id}-s${s.number}e${e.number}`,
        season: s.number,
        number: e.number,
        name: e.name,
        runtime: e.runtime,
      }))
    ),
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 sm:px-6 lg:px-10">
      <nav className="mb-4 flex items-center gap-2 text-[12px] text-muted">
        <Link href="/" className="hover:text-fog">الرئيسية</Link>
        <span className="text-muted/40">/</span>
        <Link href={`/title/${t.id}`} className="hover:text-fog">{t.title}</Link>
        <span className="text-muted/40">/</span>
        <span className="text-fog/80">مشاهدة</span>
      </nav>
      <Suspense fallback={<div className="h-40" />}>
        <WatchClient data={data} />
      </Suspense>
    </div>
  );
}
