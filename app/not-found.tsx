import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[720px] flex-col items-center px-6 py-28 text-center">
      <span className="font-[family-name:var(--font-latin)] text-[13px] tracking-[0.3em] text-brand">404</span>
      <h1 className="mt-4 font-[family-name:var(--font-display)] text-[26px] font-bold text-white sm:text-[34px]">
        الصفحة غير موجودة
      </h1>
      <p className="mt-3 text-[13.5px] leading-7 text-muted">
        الرابط الذي فتحته لا يشير إلى عمل في المكتبة. جرّب البحث أو العودة إلى الرئيسية.
      </p>
      <div className="mt-7 flex gap-3">
        <Link href="/" className="rounded-full bg-gradient-to-l from-brand to-brand-2 px-5 py-2.5 text-[13.5px] font-semibold text-white">
          الرئيسية
        </Link>
        <Link href="/search" className="rounded-full border border-line px-5 py-2.5 text-[13.5px] text-fog hover:border-white/25">
          تصفّح المكتبة
        </Link>
      </div>
    </div>
  );
}
