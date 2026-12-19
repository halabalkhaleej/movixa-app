/** A localized metadata record for one work, from a named, attributed source. */
export type MetaRecord = {
  arTitle?: string;
  arOverview?: string;
  source: 'wikidata' | 'ar-wikipedia' | 'tmdb';
  sourceUrl: string;
  license: string;
};

export type MetaQuery = { title: string; originalTitle?: string; year?: number; kind: 'movie' | 'series' };
