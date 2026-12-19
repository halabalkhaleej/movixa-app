export const site = {
  name: 'MOVIXA',
  nameAr: 'موفيكسا',
  tagline: 'سينما عربية وعالمية… بلا حساب وبلا اشتراك',
  description:
    'منصة MOVIXA لمشاهدة الأفلام والمسلسلات العربية والأجنبية: مكتبة منظمة، صفحات لكل عمل، وبحث سريع. مجانية بالكامل ولا تتطلب تسجيل حساب.',
  // Canonical address of the running app. Overridable so a custom domain needs no code change.
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://movixa-app-wi76.onrender.com',
  locale: 'ar',
};

export const nav = [
  { href: '/', label: 'الرئيسية' },
  { href: '/search?kind=film', label: 'أفلام' },
  { href: '/search?kind=series', label: 'مسلسلات' },
  { href: '/search', label: 'تصنيفات' },
  { href: '/search?sort=trending', label: 'الأكثر رواجًا' },
];
