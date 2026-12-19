import Link from 'next/link';
import { attribution } from '@/lib/catalog';
import { site } from '@/lib/brand';

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-ink-2/60">
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="font-[family-name:var(--font-latin)] text-lg font-bold tracking-[0.24em] text-fog">MOVIXA</div>
            <p className="mt-3 max-w-md text-[13px] leading-7 text-muted">
              {site.description}
            </p>
            <p className="mt-4 max-w-md text-[12.5px] leading-7 text-muted/80">
              MOVIXA لا تستضيف ملفات فيديو. تُعرض بيانات الأعمال والبوسترات من مصادر مرخّصة، ويُربط المشغّل
              بمصادر بث مرخّصة فقط: إعلانات رسمية، وأعمال في الملك العام، ومصادر مجانية مسموحة.
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-[13px] font-semibold text-fog">تصفّح</h3>
            <ul className="space-y-2 text-[13px] text-muted">
              <li><Link className="hover:text-fog" href="/search?kind=film">أفلام</Link></li>
              <li><Link className="hover:text-fog" href="/search?kind=series">مسلسلات</Link></li>
              <li><Link className="hover:text-fog" href="/search?sort=rating">الأعلى تقييمًا</Link></li>
              <li><Link className="hover:text-fog" href="/list">قائمتي</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[13px] font-semibold text-fog">مصادر البيانات</h3>
            <ul className="space-y-2 text-[12.5px] text-muted">
              {attribution.map((a) => (
                <li key={a.name}>
                  <a href={a.url} target="_blank" rel="noreferrer noopener" className="hover:text-fog">
                    {a.name}
                  </a>
                  <span className="text-muted/60"> — {a.license}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-[12px] text-muted/70 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {site.name}. جميع الحقوق محفوظة لأصحابها.</span>
          <span>صُنع بعناية للسينما العربية.</span>
        </div>
      </div>
    </footer>
  );
}
