'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { asset } from '@/lib/asset';

const LIST_KEY = 'movixa:list';

type Mini = { id: string; title: string; poster: string; year: number | null; kind: 'film' | 'series'; genre?: string };

export default function MyList({ items }: { items: Mini[] }) {
  const [ids, setIds] = useState<string[] | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LIST_KEY);
      setIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setIds([]);
    }
  }, []);

  const remove = (id: string) => {
    const next = (ids || []).filter((x) => x !== id);
    localStorage.setItem(LIST_KEY, JSON.stringify(next));
    setIds(next);
  };

  if (ids === null) {
    return <p className="mt-10 text-[13px] text-muted">جارٍ تحميل قائمتك…</p>;
  }

  const saved = ids.map((id) => items.find((i) => i.id === id)).filter(Boolean) as Mini[];

  if (!saved.length) {
    return (
      <div className="mt-10 rounded-2xl border border-line bg-surface/50 p-10 text-center">
        <p className="text-[15px] font-medium text-fog">قائمتك فارغة</p>
        <p className="mt-2 text-[13px] text-muted">افتح أي عمل واضغط «أضف إلى قائمتي» ليظهر هنا. القائمة محفوظة على جهازك فقط.</p>
        <Link href="/search" className="mt-5 inline-flex rounded-full border border-line px-5 py-2.5 text-[13px] text-fog hover:border-white/25">
          تصفّح المكتبة
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {saved.map((t) => (
        <div key={t.id} className="group relative">
          <Link href={`/title/${t.id}`} className="block">
            <div className="aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface poster-shadow">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(t.poster)} alt={t.title} className="h-full w-full object-cover" loading="lazy" />
            </div>
            <p className="mt-2 line-clamp-2 text-[12.5px] text-fog/90">{t.title}</p>
            <p className="mt-0.5 text-[11px] text-muted">
              {[t.year, t.genre].filter(Boolean).join(' · ')}
            </p>
          </Link>
          <button
            onClick={() => remove(t.id)}
            aria-label={`إزالة ${t.title}`}
            className="absolute end-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-fog opacity-0 backdrop-blur transition group-hover:opacity-100"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
