import Hero from '@/components/Hero';
import Rail from '@/components/Rail';
import ContinueWatching from '@/components/ContinueWatching';
import { allTitles, films, homeSections, heroTitle, series } from '@/lib/catalog';

export default function HomePage() {
  const stats = [
    { value: allTitles.length, label: 'عملًا في المكتبة' },
    { value: series.length, label: 'مسلسلًا' },
    { value: films.length, label: 'فيلمًا' },
    { value: allTitles.reduce((n, t) => n + (t.episodes || 0), 0), label: 'حلقة مفهرسة' },
  ];

  return (
    <>
      <Hero t={heroTitle} />

      <div className="mx-auto -mt-4 max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-ink-2/80 px-4 py-4 text-center sm:py-5">
              <div className="font-[family-name:var(--font-display)] text-[22px] font-bold text-fog sm:text-[26px]">
                {s.value.toLocaleString('en-US')}
              </div>
              <div className="mt-1 text-[11.5px] text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <ContinueWatching />

      {homeSections.map((s) => (
        <Rail key={s.id} title={s.title} subtitle={s.subtitle} items={s.items} href={`/search`} />
      ))}
    </>
  );
}
