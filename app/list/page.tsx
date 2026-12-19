import type { Metadata } from 'next';
import MyList from '@/components/MyList';
import { allTitles, genreAr, poster } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'قائمتي',
  description: 'الأعمال التي أضفتها إلى قائمتك على MOVIXA. محفوظة على جهازك.',
  robots: { index: false, follow: false },
};

export default function ListPage() {
  const items = allTitles.map((t) => ({
    id: t.id,
    title: t.title,
    poster: poster(t),
    year: t.year,
    kind: t.kind,
    genre: t.genres[0] ? genreAr(t.genres[0]) : undefined,
  }));

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-10 sm:px-6 lg:px-10">
      <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold text-white sm:text-[32px]">قائمتي</h1>
      <p className="mt-2 text-[13px] text-muted">محفوظة على هذا الجهاز فقط — بلا حساب ولا تسجيل.</p>
      <MyList items={items} />
    </div>
  );
}
