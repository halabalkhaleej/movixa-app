'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { nav, site } from '@/lib/brand';

function Mark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="mx" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff3d5a" />
          <stop offset="100%" stopColor="#ff8a3d" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="45" height="45" rx="13" fill="#0f0f16" stroke="url(#mx)" strokeWidth="1.5" />
      <path d="M19 15.5 33.5 24 19 32.5Z" fill="url(#mx)" />
      <path d="M13 17.5v13" stroke="url(#mx)" strokeWidth="2.6" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => setOpen(false), [pathname]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line glass">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:h-[72px] sm:gap-6 sm:px-6 lg:px-10">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label={site.name}>
          <Mark />
          <span className="flex flex-col leading-none">
            <span className="font-[family-name:var(--font-latin)] text-[19px] font-bold tracking-[0.22em] text-fog">
              MOVIXA
            </span>
            <span className="mt-1 hidden text-[10px] tracking-[0.12em] text-muted sm:block">سينما بلا حدود</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-2 text-[13.5px] text-muted transition hover:bg-white/5 hover:text-fog"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <form onSubmit={submit} className="hidden items-center md:flex">
            <div className="flex h-10 items-center gap-2 rounded-full border border-line bg-white/[0.04] px-3.5 transition focus-within:border-brand/60 focus-within:bg-white/[0.07]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.2-3.2" strokeLinecap="round" />
              </svg>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ابحث عن فيلم أو مسلسل…"
                className="w-44 bg-transparent text-[13px] text-fog placeholder:text-muted/80 focus:outline-none xl:w-60"
                aria-label="بحث"
              />
            </div>
          </form>

          <Link
            href="/list"
            className="hidden h-10 items-center gap-2 rounded-full border border-line px-3.5 text-[13px] text-fog transition hover:border-brand/50 hover:bg-white/5 sm:flex"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
            </svg>
            قائمتي
          </Link>

          <button
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-fog lg:hidden"
            aria-label="القائمة"
            aria-expanded={open}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9">
              {open ? <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-ink/95 px-4 pb-5 pt-3 lg:hidden">
          <form onSubmit={submit} className="mb-3">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث عن فيلم أو مسلسل…"
              className="h-11 w-full rounded-xl border border-line bg-white/[0.04] px-4 text-sm text-fog placeholder:text-muted focus:border-brand/60 focus:outline-none"
              aria-label="بحث"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            {[...nav, { href: '/list', label: 'قائمتي' }].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl border border-line bg-white/[0.03] px-3 py-2.5 text-sm text-fog"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
