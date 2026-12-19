import Link from 'next/link';
import { countryAr, genreAr, poster, type Title } from '@/lib/catalog';
import { asset } from '@/lib/asset';

export default function PosterCard({ t, wide = false }: { t: Title; wide?: boolean }) {
  const meta = [t.year ? String(t.year) : null, t.genres[0] ? genreAr(t.genres[0]) : null].filter(Boolean).join(' · ');
  return (
    <Link
      href={`/title/${t.id}`}
      className={`card-hover group block shrink-0 ${wide ? 'w-[210px] sm:w-[240px]' : 'w-[142px] sm:w-[164px] lg:w-[180px]'}`}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface poster-shadow">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset(poster(t))}
          alt={t.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-black/20 opacity-70 transition group-hover:opacity-95" />

        {t.rating ? (
          <span className="absolute end-2 top-2 flex items-center gap-1 rounded-full bg-black/65 px-2 py-[3px] text-[11px] font-semibold text-fog backdrop-blur">
            <svg viewBox="0 0 24 24" className="h-3 w-3 text-brand-2" fill="currentColor">
              <path d="m12 3 2.6 5.6 6.1.8-4.5 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.3 9.4l6.1-.8Z" />
            </svg>
            {t.rating.toFixed(1)}
          </span>
        ) : null}

        <span className="absolute start-2 top-2 rounded-full bg-black/55 px-2 py-[3px] text-[10.5px] font-medium text-fog/90 backdrop-blur">
          {t.kind === 'film' ? 'فيلم' : 'مسلسل'}
        </span>

        <div className="absolute inset-x-0 bottom-0 translate-y-2 p-2.5 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="flex items-center justify-center gap-1.5 rounded-xl bg-white/12 py-1.5 text-[11.5px] font-medium text-fog backdrop-blur">
            التفاصيل
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>

      <div className="mt-2.5 px-0.5">
        <h3 className="line-clamp-2 text-[13px] font-medium leading-5 text-fog/95 group-hover:text-white">{t.title}</h3>
        <p className="mt-1 truncate text-[11.5px] text-muted">
          {meta}
          {t.countries[0] ? ` · ${countryAr(t.countries[0])}` : ''}
        </p>
      </div>
    </Link>
  );
}
