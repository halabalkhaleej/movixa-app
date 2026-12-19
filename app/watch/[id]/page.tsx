import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import WatchClient, { type WatchData } from '@/components/WatchClient';
import { getTitle, poster } from '@/lib/catalog';
import { asset } from '@/lib/asset';
import { db, hydrateSources } from '@/lib/db';
import type { PlaySource } from '@/components/Player';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

type Row = PlaySource & { episode_id: string | null; role: string };

/** The player is served only from verified, enabled sources. Primary first, then the best-ranked fallbacks. */
function loadSources(titleId: string) {
  const rows = db()
    .prepare(
      `SELECT id, episode_id, kind, url, quality, provider, license_basis, role
       FROM sources
       WHERE title_id = ? AND enabled = 1 AND check_status = 'ok'
       ORDER BY CASE role WHEN 'primary' THEN 0 ELSE 1 END, rank DESC`
    )
    .all(titleId) as Row[];
  const out: { title: PlaySource[]; episodes: Record<string, PlaySource[]> } = { title: [], episodes: {} };
  for (const r of rows) {
    const item: PlaySource = {
      id: r.id,
      kind: r.kind,
      url: r.url,
      quality: r.quality,
      provider: r.provider,
      license_basis: r.license_basis,
    };
    if (r.episode_id) (out.episodes[r.episode_id] ||= []).push(item);
    else out.title.push(item);
  }
  return out;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const t = getTitle(id);
  return { title: t ? `مشاهدة ${t.title}` : 'مشاهدة', robots: { index: false, follow: true } };
}

export default async function WatchPage({ params }: Props) {
  const { id } = await params;
  await hydrateSources();
  const t = getTitle(id);
  if (!t) notFound();

  const data: WatchData = {
    titleId: t.id,
    poster: asset(poster(t)),
    titleName: t.title,
    year: t.year,
    sources: loadSources(t.id),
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
