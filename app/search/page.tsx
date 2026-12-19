'use client';

import Link from 'next/link';
import { Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import index from '@/content/index.json';
import { asset } from '@/lib/asset';

type Row = {
  id: string;
  title: string;
  o: string;
  year: number | null;
  kind: 'film' | 'series';
  g: string[];
  p: string;
  r: number | null;
  c: string[];
  pop: number;
};

const GENRE_AR: Record<string, string> = {
  Action: 'أكشن', Adventure: 'مغامرة', Comedy: 'كوميديا', Drama: 'دراما', Horror: 'رعب', Thriller: 'إثارة',
  Mystery: 'غموض', Romance: 'رومانسي', Fantasy: 'فانتازيا', 'Sci-Fi': 'خيال علمي', Animation: 'أنيميشن',
  Crime: 'جريمة', Documentary: 'وثائقي', Family: 'عائلي', Music: 'موسيقى', History: 'تاريخي', War: 'حرب',
  Western: 'غربي', Supernatural: 'خارق للطبيعة', Psychological: 'نفسي', Sports: 'رياضة', Mecha: 'ميكا',
  School: 'مدرسي', Espionage: 'تجسس', Legal: 'قانوني', Medical: 'طبي',
};
const genreAr = (g: string) => GENRE_AR[g] || g;

function Results() {
  const params = useSearchParams();
  const q = (params.get('q') || '').trim().toLowerCase();
  const kind = params.get('kind');
  const sort = params.get('sort') || 'popular';
  const rows = index as Row[];

  const results = useMemo(() => {
    let list = rows.filter((t) => (kind === 'film' || kind === 'series' ? t.kind === kind : true));
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.o.toLowerCase().includes(q) ||
          String(t.year ?? '').includes(q) ||
          t.g.some((g) => genreAr(g).includes(q) || g.toLowerCase().includes(q))
      );
    }
    if (sort === 'rating') list = [...list].sort((a, b) => (b.r ?? 0) - (a.r ?? 0));
    else if (sort === 'new') list = [...list].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    else list = [...list].sort((a, b) => b.pop - a.pop);
    return list;
  }, [q, kind, sort, rows]);

  const chip = (label: string, patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q: params.get('q') || undefined, kind, sort: params.get('sort') || undefined, ...patch };
    Object.entries(merged).forEach(([k, v]) => {
      if (v && !(k === 'sort' && v === 'popular') && !(k === 'kind' && v === 'all')) p.set(k, v);
    });
    const qs = p.toString();
    return qs ? `/search?${qs}` : '/search';
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-10 sm:px-6 lg:px-10">
      <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold text-white sm:text-[32px]">
        {q ? `نتائج البحث عن «${q}»` : 'كل المكتبة'}
      </h1>
      <p className="mt-2 text-[13px] text-muted">
        {results.length.toLocaleString('en-US')} عملًا{kind === 'film' ? ' · أفلام فقط' : kind === 'series' ? ' · مسلسلات فقط' : ''}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {[
          { label: 'الكل', patch: { kind: 'all' } },
          { label: 'أفلام', patch: { kind: 'film' } },
          { label: 'مسلسلات', patch: { kind: 'series' } },
        ].map((t) => {
          const active = (kind || 'all') === t.patch.kind;
          return (
            <Link key={t.label} href={chip(t.label, t.patch)}
              className={`rounded-full border px-4 py-2 text-[12.5px] transition ${active ? 'border-brand/50 bg-brand/12 text-brand' : 'border-line bg-white/[0.04] text-muted hover:text-fog'}`}>
              {t.label}
            </Link>
          );
        })}
        <span className="mx-2 hidden h-5 w-px bg-line sm:block" />
        {[
          { label: 'الأكثر رواجًا', patch: { sort: 'popular' } },
          { label: 'الأعلى تقييمًا', patch: { sort: 'rating' } },
          { label: 'الأحدث', patch: { sort: 'new' } },
        ].map((s) => {
          const active = sort === s.patch.sort;
          return (
            <Link key={s.label} href={chip(s.label, s.patch)}
              className={`rounded-full border px-4 py-2 text-[12.5px] transition ${active ? 'border-white/25 bg-white/[0.1] text-fog' : 'border-line text-muted hover:text-fog'}`}>
              {s.label}
            </Link>
          );
        })}
      </div>

      {results.length ? (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {results.slice(0, 240).map((t) => (
            <Link key={t.id} href={`/title/${t.id}`} className="card-hover group block">
              <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface poster-shadow">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(t.p)} alt={t.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.06]" />
                {t.r ? (
                  <span className="absolute end-2 top-2 rounded-full bg-black/65 px-2 py-[3px] text-[11px] font-semibold text-fog backdrop-blur">{t.r.toFixed(1)}</span>
                ) : null}
              </div>
              <h3 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-5 text-fog/95">{t.title}</h3>
              <p className="mt-1 truncate text-[11.5px] text-muted">{[t.year, t.g[0] ? genreAr(t.g[0]) : null].filter(Boolean).join(' · ')}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-16 rounded-2xl border border-line bg-surface/50 p-10 text-center">
          <p className="text-[15px] font-medium text-fog">لا نتائج مطابقة</p>
          <p className="mt-2 text-[13px] text-muted">جرّب اسمًا آخر، أو تصفّح المكتبة كاملة.</p>
          <Link href="/search" className="mt-5 inline-flex rounded-full border border-line px-5 py-2.5 text-[13px] text-fog hover:border-white/25">
            عرض كل الأعمال
          </Link>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1400px] px-4 py-10 text-[13px] text-muted">جارٍ التحميل…</div>}>
      <Results />
    </Suspense>
  );
}
