'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { asset } from '@/lib/asset';

export type RecentItem = {
  id: string;
  title: string;
  poster: string;
  year: number | null;
  kind: 'film' | 'series';
  genre?: string;
  ts: number;
};

export const RECENT_KEY = 'movixa:recent';

export function readRecent(): RecentItem[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const list = raw ? (JSON.parse(raw) as RecentItem[]) : [];
    return Array.isArray(list) ? list.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export default function ContinueWatching() {
  const [items, setItems] = useState<RecentItem[] | null>(null);

  useEffect(() => setItems(readRecent()), []);

  if (!items || items.length === 0) return null;

  return (
    <section className="mt-12 sm:mt-14">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-[19px] font-semibold text-fog sm:text-[22px]">
              أكمل المشاهدة
            </h2>
            <p className="mt-1 text-[12px] text-muted">آخر ما فتحته على هذا الجهاز</p>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem(RECENT_KEY);
              setItems([]);
            }}
            className="text-[12px] text-muted transition hover:text-fog"
          >
            مسح السجل
          </button>
        </div>

        <div className="rail mt-4 flex gap-3 overflow-x-auto pb-2 sm:gap-4">
          {items.map((it) => (
            <Link key={it.id} href={`/title/${it.id}`} className="card-hover group block w-[142px] shrink-0 sm:w-[164px] lg:w-[180px]">
              <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(it.poster)} alt={it.title} loading="lazy" className="h-full w-full object-cover opacity-90" />
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                  <div className="h-full w-1/3 bg-gradient-to-l from-brand to-brand-2" />
                </div>
              </div>
              <p className="mt-2 line-clamp-1 text-[12.5px] text-fog/90">{it.title}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
