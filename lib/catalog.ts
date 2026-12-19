import catalog from '@/content/catalog.json';

export type Kind = 'film' | 'series';

export type Episode = {
  number: number;
  name: string;
  airdate: string | null;
  runtime: number | null;
  summary: string;
};

export type Season = { number: number; episodes: Episode[] };

export type Title = {
  id: string;
  kind: Kind;
  title: string;
  titleOriginal: string;
  year: number | null;
  premiered?: string | null;
  countries: string[];
  language: string | null;
  genres: string[];
  rating: number | null;
  ratingScale?: number;
  popularity: number;
  poster: string;
  posterLocal?: string;
  backdrop: string | null;
  runtime: number | null;
  episodes?: number | null;
  status?: string | null;
  network?: string | null;
  directors?: string[];
  synopsis: string;
  synopsisAr?: string;
  synopsisArSource?: string;
  seasons?: Season[];
  source: {
    provider: string;
    license: string;
    url: string;
    externalId: string;
    imageCredit?: string;
  };
};

export const attribution = catalog.attribution as { name: string; license: string; url: string }[];
export const allTitles = catalog.titles as Title[];

const poster = (t: Title) => t.posterLocal || t.poster;

export const GENRE_AR: Record<string, string> = {
  Action: 'أكشن',
  Adventure: 'مغامرة',
  Comedy: 'كوميديا',
  Drama: 'دراما',
  Horror: 'رعب',
  Thriller: 'إثارة',
  Mystery: 'غموض',
  Romance: 'رومانسي',
  Fantasy: 'فانتازيا',
  'Sci-Fi': 'خيال علمي',
  'Science Fiction': 'خيال علمي',
  Animation: 'أنيميشن',
  Anime: 'أنيمي',
  Crime: 'جريمة',
  Documentary: 'وثائقي',
  Family: 'عائلي',
  Music: 'موسيقى',
  History: 'تاريخي',
  War: 'حرب',
  Western: 'غربي',
  Supernatural: 'خارق للطبيعة',
  Psychological: 'نفسي',
  Sports: 'رياضة',
  'Slice of Life': 'من الحياة',
  Mecha: 'ميكا',
  School: 'مدرسي',
  Espionage: 'تجسس',
  Legal: 'قانوني',
  Medical: 'طبي',
  'Action & Adventure': 'أكشن ومغامرة',
  'drama film': 'دراما',
  'horror film': 'رعب',
  'war film': 'حرب',
  'comedy film': 'كوميديا',
  'action film': 'أكشن',
  'romance film': 'رومانسي',
  'biographical film': 'سيرة',
  'medieval film': 'تاريخي',
  'sword-and-sandal film': 'تاريخي',
  'slasher film': 'رعب',
  'rape and revenge film': 'إثارة',
  'thriller film': 'إثارة',
};

export const genreAr = (g: string) => GENRE_AR[g] || g;

export const COUNTRY_AR: Record<string, string> = {
  EG: 'مصر',
  SA: 'السعودية',
  AE: 'الإمارات',
  QA: 'قطر',
  KW: 'الكويت',
  BH: 'البحرين',
  OM: 'عُمان',
  JO: 'الأردن',
  LB: 'لبنان',
  SY: 'سوريا',
  IQ: 'العراق',
  MA: 'المغرب',
  TN: 'تونس',
  DZ: 'الجزائر',
  LY: 'ليبيا',
  SD: 'السودان',
  YE: 'اليمن',
  PS: 'فلسطين',
  US: 'الولايات المتحدة',
  GB: 'بريطانيا',
  JP: 'اليابان',
  KR: 'كوريا الجنوبية',
  ES: 'إسبانيا',
  FR: 'فرنسا',
  TR: 'تركيا',
  IT: 'إيطاليا',
  DE: 'ألمانيا',
  CA: 'كندا',
  AU: 'أستراليا',
  IN: 'الهند',
  CN: 'الصين',
  MX: 'المكسيك',
  BR: 'البرازيل',
  SE: 'السويد',
  DK: 'الدنمارك',
  NO: 'النرويج',
  NL: 'هولندا',
  BE: 'بلجيكا',
  IE: 'أيرلندا',
  NZ: 'نيوزيلندا',
  AR: 'الأرجنتين',
  CO: 'كولومبيا',
  CL: 'تشيلي',
  PL: 'بولندا',
  RU: 'روسيا',
  ZA: 'جنوب أفريقيا',
  NG: 'نيجيريا',
  PH: 'الفلبين',
  TH: 'تايلاند',
  ID: 'إندونيسيا',
  TW: 'تايوان',
  HK: 'هونغ كونغ',
  // Wikidata returns English country names
  Egypt: 'مصر',
  'Saudi Arabia': 'السعودية',
  'United Arab Emirates': 'الإمارات',
  Qatar: 'قطر',
  Kuwait: 'الكويت',
  Bahrain: 'البحرين',
  Oman: 'عُمان',
  Jordan: 'الأردن',
  Lebanon: 'لبنان',
  Syria: 'سوريا',
  Iraq: 'العراق',
  Morocco: 'المغرب',
  Tunisia: 'تونس',
  Algeria: 'الجزائر',
  Libya: 'ليبيا',
  Sudan: 'السودان',
  Yemen: 'اليمن',
  Palestine: 'فلسطين',
  Spain: 'إسبانيا',
  France: 'فرنسا',
  Italy: 'إيطاليا',
  Germany: 'ألمانيا',
  Japan: 'اليابان',
  Turkey: 'تركيا',
  'United States of America': 'الولايات المتحدة',
};

const ARAB_CODES = new Set(['EG', 'SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'JO', 'LB', 'SY', 'IQ', 'MA', 'TN', 'DZ', 'LY', 'SD', 'YE', 'PS']);

export const countryAr = (c: string) => COUNTRY_AR[c] || c;

/** An Arabic-language work: its page must read as Arabic, never English. */
export const isArabicWork = (t: Title) => t.language === 'Arabic' || /[؀-ۿ]/.test(t.title);

const ARAB_NAMES = new Set(['مصر', 'السعودية', 'الإمارات', 'قطر', 'الكويت', 'البحرين', 'عُمان', 'الأردن', 'لبنان', 'سوريا', 'العراق', 'المغرب', 'تونس', 'الجزائر', 'ليبيا', 'السودان', 'اليمن', 'فلسطين']);

export const isArabic = (t: Title) =>
  t.language === 'Arabic' || t.countries.some((c) => ARAB_CODES.has(c) || ARAB_NAMES.has(countryAr(c)));

const byRating = (a: Title, b: Title) => (b.rating ?? 0) - (a.rating ?? 0);
const byYear = (a: Title, b: Title) => (b.premiered || String(b.year || '')).localeCompare(a.premiered || String(a.year || ''));
const byPopularity = (a: Title, b: Title) => b.popularity - a.popularity;

export const series = allTitles.filter((t) => t.kind === 'series');
export const films = allTitles.filter((t) => t.kind === 'film');

export const arabicSeries = series.filter((t) => t.language === 'Arabic');
export const foreignSeries = series.filter((t) => t.language !== 'Arabic');
export const animation = allTitles.filter((t) => t.source.provider === 'AniList' || t.genres.includes('Animation'));
export const animeFilms = films.filter((t) => t.source.provider === 'AniList');
export const arabicFilms = films.filter((t) => t.source.provider === 'Wikidata');
export const foreignFilms = films.filter((t) => t.source.provider !== 'Wikidata' && t.source.provider !== 'AniList');

const has = (t: Title, g: string) => t.genres.some((x) => x.toLowerCase() === g.toLowerCase());

export const topRated = [...allTitles].filter((t) => t.rating).sort(byRating).slice(0, 20);
export const trending = [...allTitles].sort(byPopularity).slice(0, 20);
export const latestSeries = [...series].sort(byYear).slice(0, 20);
export const latestFilms = [...films].sort(byYear).slice(0, 20);

export const genreRails = [
  { key: 'Horror', ar: 'رعب' },
  { key: 'Action', ar: 'أكشن' },
  { key: 'Comedy', ar: 'كوميديا' },
  { key: 'Drama', ar: 'دراما' },
]
  .map((g) => ({ ...g, items: allTitles.filter((t) => has(t, g.key)) }))
  .filter((g) => g.items.length >= 6);

export type Section = { id: string; title: string; subtitle?: string; items: Title[] };

export const homeSections: Section[] = [
  { id: 'latest-series', title: 'أحدث المسلسلات', subtitle: 'أحدث ما أُضيف إلى المكتبة', items: latestSeries },
  { id: 'arabic-series', title: 'مسلسلات عربية', subtitle: 'من مصر والخليج والشام', items: arabicSeries },
  { id: 'foreign-series', title: 'مسلسلات أجنبية', items: foreignSeries.slice(0, 20) },
  { id: 'animation', title: 'أنيميشن', items: animation.slice(0, 20) },
  { id: 'arabic-films', title: 'أفلام عربية', items: arabicFilms.slice(0, 20) },
  { id: 'latest-films', title: 'أحدث الأفلام', items: latestFilms },
  { id: 'top-rated', title: 'الأعلى تقييمًا', items: topRated },
  { id: 'trending', title: 'الأكثر رواجًا', subtitle: 'حسب بيانات الشعبية لدى مزوّدي البيانات', items: trending },
  ...genreRails.map((g) => ({ id: `genre-${g.key.toLowerCase()}`, title: `أفلام ومسلسلات ${g.ar}`, items: g.items.slice(0, 20) })),
].filter((s) => s.items.length > 0);

export function getTitle(id: string) {
  return allTitles.find((t) => t.id === id);
}

export function similarTo(t: Title, limit = 12) {
  const scored = allTitles
    .filter((x) => x.id !== t.id)
    .map((x) => ({
      x,
      score: x.genres.filter((g) => t.genres.includes(g)).length * 2 + (x.kind === t.kind ? 1 : 0),
    }))
    .filter((s) => s.score > 1)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.x);
}

export function searchTitles(query: string, kind?: Kind) {
  const q = query.trim().toLowerCase();
  return allTitles
    .filter((t) => (kind ? t.kind === kind : true))
    .filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.titleOriginal.toLowerCase().includes(q) ||
        String(t.year ?? '').includes(q) ||
        t.genres.some((g) => genreAr(g).includes(q) || g.toLowerCase().includes(q)) ||
        t.countries.some((c) => countryAr(c).includes(q))
    )
    .sort(byPopularity);
}

export const heroTitle: Title =
  arabicSeries.find((t) => t.title === 'الحشاشين') ||
  arabicSeries.slice().sort(byPopularity)[0] ||
  allTitles.slice().sort(byPopularity)[0];

export { poster };
