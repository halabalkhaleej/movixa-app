import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import PosterCard from '@/components/PosterCard';
import Rail from '@/components/Rail';
import { AddToList, TrackVisit } from '@/components/ClientBits';
import { allTitles, countryAr, genreAr, getTitle, isArabicWork, poster, similarTo } from '@/lib/catalog';
import { asset } from '@/lib/asset';
import { site } from '@/lib/brand';

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return allTitles.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const t = getTitle(id);
  if (!t) return { title: 'العمل غير موجود' };
  const desc = t.synopsis
    ? t.synopsis.slice(0, 160)
    : `${t.title}${t.year ? ` (${t.year})` : ''} — ${t.kind === 'film' ? 'فيلم' : 'مسلسل'} على ${site.name}.`;
  return {
    title: `${t.title}${t.year ? ` (${t.year})` : ''}`,
    description: desc,
    openGraph: {
      title: `${t.title} — ${site.name}`,
      description: desc,
      images: [{ url: asset(poster(t)) }],
      type: 'video.other',
    },
    alternates: { canonical: `/title/${t.id}` },
  };
}

export default async function TitlePage({ params }: Props) {
  const { id } = await params;
  const t = getTitle(id);
  if (!t) notFound();

  const similar = similarTo(t, 14);
  const arabic = isArabicWork(t);
  const description = arabic ? t.synopsisAr : t.synopsisAr || t.synopsis;
  const isEnglishText = !arabic && !t.synopsisAr && /[a-zA-Z]{4,}/.test(t.synopsis.slice(0, 60));

  const facts = [
    t.year ? { k: 'سنة الإنتاج', v: String(t.year) } : null,
    t.countries.length ? { k: 'الدولة', v: t.countries.map(countryAr).join(' · ') } : null,
    t.kind === 'film'
      ? t.runtime
        ? { k: 'المدة', v: `${t.runtime} دقيقة` }
        : null
      : t.seasons?.length
        ? { k: 'المواسم', v: String(t.seasons.length) }
        : null,
    t.kind === 'series' && t.episodes ? { k: 'الحلقات', v: String(t.episodes) } : null,
    t.directors?.length ? { k: 'المخرج', v: t.directors.join(' · ') } : null,
    t.network ? { k: 'الشبكة', v: t.network } : null,
    t.status ? { k: 'الحالة', v: t.status === 'Running' ? 'مستمر' : t.status === 'Ended' ? 'منتهي' : t.status } : null,
    { k: 'المصدر', v: `${t.source.provider} · ${t.source.license}` },
  ].filter(Boolean) as { k: string; v: string }[];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': t.kind === 'film' ? 'Movie' : 'TVSeries',
    name: t.title,
    alternateName: t.titleOriginal,
    ...(t.year ? { datePublished: String(t.year) } : {}),
    ...(t.genres.length ? { genre: t.genres.map(genreAr) } : {}),
    ...(t.synopsis ? { description: t.synopsis.slice(0, 500) } : {}),
    image: asset(poster(t)),
    ...(t.rating ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: t.rating, bestRating: 10, ratingCount: 1 } } : {}),
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TrackVisit
        item={{
          id: t.id,
          title: t.title,
          poster: poster(t),
          year: t.year,
          kind: t.kind,
          genre: t.genres[0] ? genreAr(t.genres[0]) : undefined,
          ts: Date.now(),
        }}
      />

      <div className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset(t.backdrop || poster(t))}
            alt=""
            aria-hidden="true"
            className="h-full w-full scale-105 object-cover object-[center_25%] opacity-40 blur-[2px]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/85 to-ink/45" />
        </div>

        <div className="mx-auto max-w-[1400px] px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-10">
          <nav className="mb-6 flex items-center gap-2 text-[12px] text-muted">
            <Link href="/" className="hover:text-fog">الرئيسية</Link>
            <span className="text-muted/40">/</span>
            <Link href={`/search?kind=${t.kind}`} className="hover:text-fog">
              {t.kind === 'film' ? 'أفلام' : 'مسلسلات'}
            </Link>
            <span className="text-muted/40">/</span>
            <span className="text-fog/80">{t.title}</span>
          </nav>

          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-10">
            <div className="w-[168px] shrink-0 sm:w-[210px] lg:w-[248px]">
              <div className="overflow-hidden rounded-2xl border border-white/10 poster-shadow">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(poster(t))} alt={t.title} className="aspect-[2/3] w-full object-cover" />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="font-[family-name:var(--font-display)] text-[30px] font-bold leading-tight text-white sm:text-[40px]">
                {t.title}
              </h1>
              {t.titleOriginal && t.titleOriginal !== t.title && !arabic ? (
                <p className="mt-1.5 font-[family-name:var(--font-latin)] text-[13px] text-muted" dir="ltr">
                  {t.titleOriginal}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {t.rating ? (
                  <span className="flex items-center gap-1.5 rounded-full bg-brand/12 px-3 py-1.5 text-[12.5px] font-semibold text-brand">
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
                      <path d="m12 3 2.6 5.6 6.1.8-4.5 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.3 9.4l6.1-.8Z" />
                    </svg>
                    {t.rating.toFixed(1)} / 10
                  </span>
                ) : null}
                {t.genres.slice(0, 4).map((g) => (
                  <span key={g} className="rounded-full border border-line bg-white/[0.05] px-3 py-1.5 text-[12px] text-fog/85">
                    {genreAr(g)}
                  </span>
                ))}
              </div>

              <p
                className="mt-5 max-w-2xl text-[13.5px] leading-8 text-fog/80"
                dir={isEnglishText ? 'ltr' : 'rtl'}
              >
                {description || 'لا يتوفر وصف عربي لهذا العمل بعد.'}
              </p>
              {t.synopsisAr ? (
                <p className="mt-1 text-[11.5px] text-muted/70">الوصف من ويكيبيديا العربية (CC BY-SA).</p>
              ) : isEnglishText ? (
                <p className="mt-1 text-[11.5px] text-muted/70">الوصف منقول من مصدر البيانات بالإنجليزية.</p>
              ) : null}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={`/watch/${t.id}`}
                  className="flex h-12 items-center gap-2.5 rounded-full bg-gradient-to-l from-brand to-brand-2 px-6 text-[14px] font-semibold text-white shadow-[0_16px_40px_-18px_rgba(255,61,90,0.9)] transition hover:brightness-110"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
                  شاهد الآن
                </Link>
                <AddToList id={t.id} title={t.title} />
                <a
                  href={t.source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex h-12 items-center gap-2 rounded-full border border-line bg-white/[0.06] px-5 text-[14px] font-medium text-fog transition hover:border-white/25 hover:bg-white/[0.1]"
                >
                  صفحة المصدر
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </div>

              <div className="mt-6 flex items-start gap-2 rounded-xl border border-line bg-white/[0.03] p-3 text-[12px] leading-6 text-muted">
                <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-brand-2" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5M12 8h.01" strokeLinecap="round" />
                </svg>
                <span>
                  المشغّل داخل الصفحة يُفعَّل عند ربط مصدر بث مرخّص لهذا العمل (إعلان رسمي أو مصدر مجاني مسموح).
                  MOVIXA لا تعرض روابط بث غير مرخصة.
                </span>
              </div>
            </div>
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.k} className="bg-ink-2/80 px-4 py-3.5">
                <dt className="text-[11px] text-muted">{f.k}</dt>
                <dd className="mt-1 text-[13px] font-medium text-fog">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {t.seasons?.length ? (
        <section className="mx-auto mt-6 max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <h2 className="font-[family-name:var(--font-display)] text-[20px] font-semibold text-fog">المواسم والحلقات</h2>
          <div className="mt-4 space-y-3">
            {t.seasons.map((s) => {
              const dates = new Set(s.episodes.map((e) => e.airdate).filter(Boolean));
              const showDates = dates.size > 1;
              return (
              <details key={s.number} className="group rounded-2xl border border-line bg-surface/60" open={s.number === 1}>
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5">
                  <span className="text-[14px] font-medium text-fog">
                    الموسم {s.number}
                    <span className="ms-2 text-[12px] text-muted">({s.episodes.length} حلقة)</span>
                  </span>
                  <svg viewBox="0 0 24 24" className="h-4 w-4 text-muted transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </summary>
                <ol className="divide-y divide-white/5 border-t border-line">
                  {s.episodes.map((e) => {
                    const generic = !e.name || /^Episode\s*\d+$/i.test(e.name);
                    const label = generic ? `الحلقة ${e.number}` : e.name;
                    const meta = [showDates ? e.airdate : null, e.runtime ? `${e.runtime} دقيقة` : null].filter(Boolean).join(' · ');
                    return (
                      <li key={`${s.number}-${e.number}`} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="w-7 shrink-0 text-[11.5px] font-semibold text-muted">{e.number}</span>
                        <span className="min-w-0 flex-1 truncate text-[13px] text-fog/95">{label}</span>
                        {meta ? <span className="shrink-0 text-[11.5px] text-muted">{meta}</span> : null}
                        <Link
                          href={`/watch/${t.id}?ep=${t.id}-s${s.number}e${e.number}`}
                          className="shrink-0 rounded-full border border-line px-3 py-1 text-[11px] text-fog/85 hover:border-brand/50 hover:text-brand"
                        >
                          مشاهدة
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </details>
              );
            })}
          </div>
        </section>
      ) : null}

      {similar.length ? <Rail title="أعمال مشابهة" items={similar} /> : null}

      <div className="mx-auto mt-12 max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="rounded-2xl border border-line bg-surface/50 p-5">
          <h2 className="text-[14px] font-semibold text-fog">بيانات هذا العمل</h2>
          <p className="mt-2 text-[12.5px] leading-7 text-muted">
            المصدر: {t.source.provider} ({t.source.license}).{' '}
            <a href={t.source.url} target="_blank" rel="noreferrer noopener" className="text-fog/80 underline decoration-white/20 hover:text-fog">
              صفحة العمل الأصلية
            </a>
            {t.source.imageCredit ? ` · صورة البوستر: ${t.source.imageCredit}` : ''}
          </p>
        </div>
      </div>
    </article>
  );
}
