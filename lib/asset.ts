/**
 * Base-path aware asset URL. The site is published under a sub-path on GitHub Pages,
 * so every local asset (posters, media, icons) must go through this helper.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export function asset(path: string | null | undefined): string {
  if (!path) return '';
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:')) return path;
  if (BASE_PATH && path.startsWith(BASE_PATH + '/')) return path;
  return `${BASE_PATH}${path.startsWith('/') ? '' : '/'}${path}`;
}
