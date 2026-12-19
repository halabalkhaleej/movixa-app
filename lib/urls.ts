import { embedUrlFor } from './sources';

export type UrlKind = 'page' | 'embed' | 'media';

export function classifyUrl(raw: string): UrlKind {
  const u = new URL(raw);
  const host = u.hostname.replace(/^www\./, '');
  const path = u.pathname.toLowerCase();

  if (/\.(mp4|webm|m4v|m3u8|mpd)$/.test(path)) return 'media';
  if (host === 'youtube.com' && /^\/embed\//.test(path)) return 'embed';
  if (host === 'player.vimeo.com') return 'embed';
  if (host === 'archive.org' && /^\/embed\//.test(path)) return 'embed';
  if (host === 'archive.org' && /^\/download\//.test(path)) return 'media';
  return 'page';
}

export type Resolved = { kind: 'media' | 'embed'; url: string; note: string } | null;

/** Turns a title page URL into a playable URL. Returns null when the source has nothing we may embed. */
export async function resolvePlayable(raw: string): Promise<Resolved> {
  const kind = classifyUrl(raw);
  if (kind === 'media') return { kind: 'media', url: raw, note: 'رابط ملف فيديو مباشر' };
  if (kind === 'embed') return { kind: 'embed', url: raw, note: 'رابط مشغّل قابل للتضمين' };

  const u = new URL(raw);
  const host = u.hostname.replace(/^www\./, '');

  // YouTube / Vimeo page → their official embed endpoint (both permit embedding through it).
  const embed = embedUrlFor(raw);
  if (embed) return { kind: 'embed', url: embed, note: 'حُوّل رابط الصفحة إلى مشغّل التضمين الرسمي' };

  // Internet Archive item page → its best real video file.
  if (host === 'archive.org' && /^\/details\//.test(u.pathname)) {
    const id = u.pathname.split('/details/')[1]?.split('/')[0];
    if (!id) return null;
    try {
      const meta = await fetch(`https://archive.org/metadata/${id}`, {
        headers: { 'User-Agent': 'MovixaDiscovery/0.1' },
      }).then((r) => r.json());
      const files = (meta?.files ?? [])
        .filter((f: { name: string; size?: string }) => /\.mp4$/i.test(f.name) && Number(f.size || 0) > 5_000_000)
        .sort((a: { size?: string }, b: { size?: string }) => Number(b.size || 0) - Number(a.size || 0));
      const file = files.find((f: { name: string }) => !/\.ia\.mp4$/i.test(f.name)) ?? files[0];
      if (!file) return null;
      return {
        kind: 'media',
        url: `https://archive.org/download/${id}/${encodeURIComponent(file.name)}`,
        note: 'حُوّل رابط صفحة الأرشيف إلى ملف الفيديو',
      };
    } catch {
      return null;
    }
  }
  return null;
}

