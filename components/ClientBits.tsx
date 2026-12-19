'use client';

import { useEffect, useState } from 'react';
import { RECENT_KEY, readRecent, type RecentItem } from './ContinueWatching';

const LIST_KEY = 'movixa:list';

export function TrackVisit({ item }: { item: RecentItem }) {
  useEffect(() => {
    const list = readRecent().filter((x) => x.id !== item.id);
    const next = [{ ...item, ts: Date.now() }, ...list].slice(0, 12);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* storage full or blocked */
    }
  }, [item]);
  return null;
}

export function AddToList({ id, title }: { id: string; title: string }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LIST_KEY);
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      setSaved(list.includes(id));
    } catch {
      setSaved(false);
    }
  }, [id]);

  const toggle = () => {
    try {
      const raw = localStorage.getItem(LIST_KEY);
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      const next = list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];
      localStorage.setItem(LIST_KEY, JSON.stringify(next));
      setSaved(next.includes(id));
    } catch {
      /* ignore */
    }
  };

  return (
    <button
      onClick={toggle}
      aria-pressed={saved}
      title={title}
      className={`flex h-12 items-center gap-2 rounded-full border px-5 text-[14px] font-medium transition ${
        saved
          ? 'border-brand/50 bg-brand/12 text-brand'
          : 'border-line bg-white/[0.06] text-fog hover:border-white/25 hover:bg-white/[0.1]'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8">
        <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
      </svg>
      {saved ? 'في قائمتي' : 'أضف إلى قائمتي'}
    </button>
  );
}

export function ListPage() {
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LIST_KEY);
      setIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setIds([]);
    }
  }, []);

  return ids;
}
