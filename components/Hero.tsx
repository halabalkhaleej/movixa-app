import Link from 'next/link';
import { countryAr, genreAr, isArabicWork, poster, type Title } from '@/lib/catalog';
import { asset } from '@/lib/asset';

export default function Hero({ t }: { t: Title }) {
  const meta = [
    t.rating ? `${t.rating.toFixed(1)}/10` : null,
    t.year ? String(t.year) : null,
    t.countries[0] ? countryAr(t.countries[0]) : null,
    t.kind === 'series' ? (t.episodes ? `${t.episodes} حلقة` : 'مسلسل') : t.runtime ? `${t.runtime} دقيقة` : 'فيلم',
  ].filter(Boolean) as string[];

  return (
    <section className="relative isolate overflow-hidden">
      {/* blurred poster as cinematic backdrop */}
      <div className="absolute inset-0 -z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset(poster(t))}
          alt=""
          aria-hidden="true"
          className="h-full w-full scale-110 object-cover object-[center_20%] opacity-45 blur-[3px]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-ink/40" />
        <div className="absolute inset-0 bg-gradient-to-l from-ink/95 via-ink/50 to-transparent" />
      </div>

      <div className="mx-auto max-w-[1400px] px-4 pb-14 pt-14 sm:px-6 sm:pb-20 sm:pt-20 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="flex flex-col-reverse items-start gap-8 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
          <div className="max-w-2xl fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-[11.5px] font-medium text-brand">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              مختار هذا الأسبوع
            </span>

            <h1 className="mt-5 font-[family-name:var(--font-display)] text-[34px] font-bold leading-[1.15] tracking-tight text-white sm:text-[46px] lg:text-[58px]">
              {t.title}
            </h1>

            {t.titleOriginal && t.titleOriginal !== t.title && !isArabicWork(t) ? (
              <p className="mt-2 font-[family-name:var(--font-latin)] text-[13px] tracking-wide text-muted" dir="ltr">
                {t.titleOriginal}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-2 text-[12.5px] text-fog/85">
              {meta.map((m, i) => (
                <span key={m} className="flex items-center gap-2">
                  {i > 0 ? <span className="text-muted/40">•</span> : null}
                  <span className={i === 0 && t.rating ? 'font-semibold text-brand-2' : ''}>{m}</span>
                </span>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {t.genres.slice(0, 3).map((g) => (
                <span key={g} className="rounded-full border border-line bg-white/[0.05] px-2.5 py-1 text-[11.5px] text-fog/85">
                  {genreAr(g)}
                </span>
              ))}
            </div>

            {(isArabicWork(t) ? t.synopsisAr : t.synopsisAr || t.synopsis) ? (
              <p className="mt-5 line-clamp-3 max-w-xl text-[13.5px] leading-7 text-fog/75" dir="rtl">
                {isArabicWork(t) ? t.synopsisAr : t.synopsisAr || t.synopsis}
              </p>
            ) : null}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={`/title/${t.id}`}
                className="group flex h-12 items-center gap-2.5 rounded-full bg-gradient-to-l from-brand to-brand-2 px-6 text-[14px] font-semibold text-white shadow-[0_16px_40px_-18px_rgba(255,61,90,0.9)] transition hover:brightness-110"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
                صفحة العمل
              </Link>
              <Link
                href="/search?kind=series"
                className="flex h-12 items-center gap-2 rounded-full border border-line bg-white/[0.06] px-5 text-[14px] font-medium text-fog transition hover:border-white/25 hover:bg-white/[0.1]"
              >
                تصفّح المسلسلات
              </Link>
            </div>
          </div>

          <div className="shrink-0 fade-up">
            <div className="relative w-[132px] overflow-hidden rounded-2xl border border-white/10 poster-shadow sm:w-[180px] lg:w-[214px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(poster(t))} alt={t.title} className="aspect-[2/3] w-full object-cover" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
