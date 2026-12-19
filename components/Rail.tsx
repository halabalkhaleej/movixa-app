'use client';

import { useRef } from 'react';
import PosterCard from './PosterCard';
import type { Title } from '@/lib/catalog';

export default function Rail({
  title,
  subtitle,
  items,
  href,
}: {
  title: string;
  subtitle?: string;
  items: Title[];
  href?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    // RTL: positive scrollLeft moves left visually in modern browsers
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 900), behavior: 'smooth' });
  };

  if (!items.length) return null;

  return (
    <section className="mt-12 sm:mt-14">
      <div className="mx-auto flex max-w-[1400px] items-end justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-[19px] font-semibold tracking-tight text-fog sm:text-[22px]">
            {title}
          </h2>
          {subtitle ? <p className="mt-1 text-[12px] text-muted">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          {href ? (
            <a href={href} className="hidden text-[12.5px] text-muted transition hover:text-fog sm:block">
              عرض الكل
            </a>
          ) : null}
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              onClick={() => scrollBy(1)}
              aria-label="السابق"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted transition hover:border-white/25 hover:text-fog"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              onClick={() => scrollBy(-1)}
              aria-label="التالي"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted transition hover:border-white/25 hover:text-fog"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m15 6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div
        ref={ref}
        className="rail mt-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:gap-4 sm:px-6 lg:px-10"
      >
        {items.map((t) => (
          <PosterCard key={t.id} t={t} />
        ))}
        <div className="w-1 shrink-0" aria-hidden="true" />
      </div>
    </section>
  );
}
