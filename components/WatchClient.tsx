'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Player, { type PlaySource } from '@/components/Player';

export type WatchData = {
  titleId: string;
  poster: string;
  titleName: string;
  year: number | null;
  sources: { title: PlaySource[]; episodes: Record<string, PlaySource[]> };
  episodes: { id: string; season: number; number: number; name: string | null; runtime: number | null }[];
};

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
export const arNum = (n: number | string) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);

export default function WatchClient({ data }: { data: WatchData }) {
  const params = useSearchParams();
  const epId = params.get('ep');
  const ep = epId ? data.episodes.find((e) => e.id === epId) : undefined;
  const idx = ep ? data.episodes.findIndex((e) => e.id === ep.id) : -1;
  const prev = idx > 0 ? data.episodes[idx - 1] : null;
  const next = idx >= 0 && idx < data.episodes.length - 1 ? data.episodes[idx + 1] : null;
  const sources = (epId && data.sources.episodes[epId]) || data.sources.title;
  const nextHref = next ? `/watch/${data.titleId}?ep=${next.id}` : null;

  return (
    <>
      <h1 className="mb-1 font-[family-name:var(--font-display)] text-[22px] font-bold text-white sm:text-[28px]">
        {data.titleName}
        {data.year ? <span className="ms-2 text-[14px] font-normal text-muted">({data.year})</span> : null}
      </h1>
      {ep ? (
        <p className="mb-4 text-[13px] text-muted">
          الموسم {arNum(ep.season)} · الحلقة {arNum(ep.number)}
          {ep.name ? ` · ${ep.name}` : ''}
          {ep.runtime ? ` · ${arNum(ep.runtime)} دقيقة` : ''}
        </p>
      ) : (
        <div className="mb-4" />
      )}

      {sources.length ? (
        <>
          <Player
            titleId={data.titleId}
            poster={data.poster}
            sources={sources}
            episodeId={epId}
            nextHref={nextHref}
          />
          {(prev || next) && (
            <div className="mt-4 flex items-center justify-between gap-3">
              {prev ? (
                <Link href={`/watch/${data.titleId}?ep=${prev.id}`} className="rounded-full border border-line px-4 py-2 text-[12.5px] text-fog hover:border-white/25">
                  → الحلقة السابقة
                </Link>
              ) : <span />}
              {next ? (
                <Link href={`/watch/${data.titleId}?ep=${next.id}`} className="rounded-full border border-line px-4 py-2 text-[12.5px] text-fog hover:border-white/25">
                  الحلقة التالية ←
                </Link>
              ) : <span />}
            </div>
          )}
          <div className="mt-5 rounded-2xl border border-line bg-surface/50 p-4">
            <h2 className="text-[13px] font-semibold text-fog">عن هذا المصدر</h2>
            <p className="mt-1.5 text-[12.5px] leading-7 text-muted">
              {sources[0].provider} · {sources[0].license_basis === 'public-domain' ? 'ملك عام' : sources[0].license_basis}
              {sources[0].quality ? ` · جودة حتى ${sources[0].quality}p` : ''}. يُختار المصدر الأعلى ترتيبًا تلقائيًا،
              ويمكنك التبديل إلى أي مصدر احتياطي من القائمة. الروابط تُفحص دوريًا وتُستبعد عند تعطّلها.
            </p>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-line bg-surface/50 p-8 text-center">
          <p className="text-[15px] font-medium text-fog">لا يوجد مصدر تشغيل مرخّص لهذا العمل بعد</p>
          <p className="mx-auto mt-2 max-w-lg text-[13px] leading-7 text-muted">
            MOVIXA لا تعرض إلا مصادر نملك حق عرضها أو تضمينها. أضف مصدرًا من لوحة التحكم (رابط MP4 أو HLS أو DASH
            أو مشغّل يسمح بالتضمين) وسيُفحص ويظهر هنا فورًا.
          </p>
        </div>
      )}

      <div className="mt-6">
        <Link href={`/title/${data.titleId}`} className="text-[13px] text-muted hover:text-fog">
          ← رجوع إلى صفحة العمل
        </Link>
      </div>
    </>
  );
}
