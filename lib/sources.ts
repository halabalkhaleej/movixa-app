/**
 * MOVIXA source policy + verification.
 *
 * Rule (the user's own): a source is accepted only when we have the right to show or embed it.
 * Policy is checked BEFORE the network is touched: an unlicensed host is rejected by rule,
 * not discovered first and judged later. Nothing here bypasses protection, extracts protected
 * links, or re-streams content without permission.
 */

export type SourceKind = 'mp4' | 'hls' | 'dash' | 'iframe';

export type LicenseBasis =
  | 'public-domain'
  | 'official-channel'
  | 'creative-commons'
  | 'embed-permitted'
  | 'user-licensed';

export const LICENSE_LABELS: Record<LicenseBasis, string> = {
  'public-domain': 'ملك عام (Public Domain)',
  'official-channel': 'قناة رسمية لصاحب العمل',
  'creative-commons': 'مشاع إبداعي (CC)',
  'embed-permitted': 'مصدر يسمح بالتضمين في شروطه',
  'user-licensed': 'مصدر مرخّص قدّمه المشرف',
};

/** Hosts we are willing to take, per basis. Anything else needs the user-licensed basis + a note. */
const ALLOWED_HOSTS: Record<LicenseBasis, string[]> = {
  'public-domain': ['archive.org', 'commons.wikimedia.org', 'upload.wikimedia.org', 'media.xiph.org'],
  'official-channel': ['youtube.com', 'youtu.be', 'vimeo.com', 'dailymotion.com'],
  'creative-commons': ['archive.org', 'commons.wikimedia.org', 'upload.wikimedia.org'],
  'embed-permitted': ['youtube.com', 'youtu.be', 'vimeo.com', 'dailymotion.com', 'archive.org'],
  'user-licensed': [],
};

export type PolicyResult = { allowed: boolean; reason?: string; basis: LicenseBasis; host: string };

export function checkPolicy(rawUrl: string, basis: LicenseBasis, licenseNote?: string): PolicyResult {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { allowed: false, reason: 'الرابط غير صالح', basis, host: '' };
  }
  if (!/^https?:$/.test(url.protocol)) {
    return { allowed: false, reason: 'يُسمح بروابط http/https فقط', basis, host: url.hostname };
  }
  const host = url.hostname.replace(/^www\./, '');

  if (basis === 'user-licensed') {
    if (!licenseNote || licenseNote.trim().length < 8) {
      return { allowed: false, reason: 'المصدر المرخّص يحتاج توضيحًا مكتوبًا لحق العرض', basis, host };
    }
    return { allowed: true, basis, host };
  }

  const list = ALLOWED_HOSTS[basis] ?? [];
  const ok = list.some((d) => host === d || host.endsWith(`.${d}`));
  if (!ok) {
    return {
      allowed: false,
      reason: `النطاق ${host} غير مدرج تحت «${LICENSE_LABELS[basis]}». اختر أساسًا صحيحًا أو سجّل المصدر كمصدر مرخّص بتوضيح.`,
      basis,
      host,
    };
  }
  return { allowed: true, basis, host };
}

/* ------------------------------- verification ------------------------------- */

/** Strips tracking/player-only params so the same file is not stored twice. */
export function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw);
    ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','ref','referrer','fbclid','gclid'].forEach((k) => u.searchParams.delete(k));
    u.hash = '';
    return u.toString();
  } catch {
    return raw;
  }
}

/** 0 = no ads in the player, 1 = the provider injects ads. Used in ranking. */
export function adLoadFor(host: string): 0 | 1 {
  return /youtube|youtu\.be|vimeo|dailymotion/.test(host) ? 1 : 0;
}

export type VerifyResult = {
  ok: boolean;
  kind: SourceKind | null;
  httpStatus: number | null;
  contentType: string | null;
  latencyMs: number | null;
  quality: number | null;
  embedAllowed: boolean;
  ads: 0 | 1;
  rank: number;
  error?: string;
  notes: string[];
};

const TIMEOUT = 9000;

function detectKind(url: string, contentType: string | null): SourceKind | null {
  const ct = (contentType || '').toLowerCase();
  const path = new URL(url).pathname.toLowerCase();
  if (ct.includes('mpegurl') || path.endsWith('.m3u8')) return 'hls';
  if (ct.includes('dash') || path.endsWith('.mpd')) return 'dash';
  if (ct.startsWith('video/') || path.endsWith('.mp4') || path.endsWith('.webm') || path.endsWith('.m4v')) return 'mp4';
  if (ct.includes('text/html')) return 'iframe';
  return null;
}

function qualityFromText(text: string): number | null {
  const heights = [...text.matchAll(/RESOLUTION=\d+x(\d+)/gi)].map((m) => Number(m[1]));
  if (heights.length) return Math.max(...heights);
  const bw = [...text.matchAll(/BANDWIDTH=(\d+)/gi)].map((m) => Number(m[1]));
  if (bw.length) {
    const max = Math.max(...bw);
    if (max > 4_000_000) return 1080;
    if (max > 2_000_000) return 720;
    if (max > 900_000) return 480;
    return 360;
  }
  return null;
}

const YT = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/;
const VIMEO = /vimeo\.com\/(?:video\/)?(\d+)/;

export function embedUrlFor(url: string): string | null {
  const yt = url.match(YT);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&modestbranding=1`;
  const vm = url.match(VIMEO);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  const started = Date.now();
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, redirect: 'follow', headers: { 'User-Agent': 'MovixaSourceCheck/0.1' } });
    return { res, latency: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}

export async function verifySource(rawUrl: string, basis: LicenseBasis, licenseNote?: string): Promise<VerifyResult> {
  const policy = checkPolicy(rawUrl, basis, licenseNote);
  const notes: string[] = [];
  const empty: VerifyResult = {
    ok: false,
    kind: null,
    httpStatus: null,
    contentType: null,
    latencyMs: null,
    quality: null,
    embedAllowed: false,
    ads: 0,
    rank: 0,
    notes,
  };

  if (!policy.allowed) return { ...empty, error: policy.reason };

  // Embedded players: ask the provider whether embedding is permitted.
  const embed = embedUrlFor(rawUrl);
  if (embed) {
    const provider = policy.host.includes('youtu') ? 'youtube' : policy.host.includes('vimeo') ? 'vimeo' : null;
    if (provider) {
      const oembed =
        provider === 'youtube'
          ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(rawUrl)}`
          : `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(rawUrl)}`;
      try {
        const { res, latency } = await fetchWithTimeout(oembed);
        if (res.ok) {
          const meta = (await res.json()) as { title?: string; author_name?: string };
          notes.push(`التضمين مسموح (${provider}) · ${meta.author_name ?? ''}`.trim());
          return {
            ok: true,
            kind: 'iframe',
            httpStatus: res.status,
            contentType: 'text/html (embed)',
            latencyMs: latency,
            quality: 720,
            embedAllowed: true,
            ads: 1,
            rank: 700 - Math.min(Math.round(latency / 50), 40) - 60,
            notes,
          };
        }
        return { ...empty, httpStatus: res.status, error: 'المزوّد لا يسمح بتضمين هذا الرابط' };
      } catch (e) {
        return { ...empty, error: `تعذّر التحقق من التضمين: ${(e as Error).message}` };
      }
    }
  }

  // Direct media (mp4 / hls / dash) and generic iframe pages.
  try {
    const { res, latency } = await fetchWithTimeout(rawUrl, { headers: { Range: 'bytes=0-2047' } });
    const contentType = res.headers.get('content-type');
    const kind = detectKind(rawUrl, contentType);
    const httpStatus = res.status;

    if (!res.ok && httpStatus !== 206) {
      return { ...empty, httpStatus, contentType, latencyMs: latency, error: `الرابط أعاد ${httpStatus}` };
    }
    if (!kind) {
      return { ...empty, httpStatus, contentType, latencyMs: latency, error: `نوع غير مدعوم (${contentType ?? 'غير معروف'})` };
    }

    let quality: number | null = null;
    let embedAllowed = kind === 'iframe';

    if (kind === 'hls' || kind === 'dash') {
      const text = await res.text();
      quality = qualityFromText(text);
      if (!text.includes('#EXTM3U') && kind === 'hls') {
        return { ...empty, httpStatus, contentType, latencyMs: latency, error: 'ملف HLS غير صالح' };
      }
      if (kind === 'dash' && !text.includes('<MPD')) {
        return { ...empty, httpStatus, contentType, latencyMs: latency, error: 'ملف DASH غير صالح' };
      }
      notes.push(kind === 'hls' ? 'ملف HLS سليم' : 'ملف DASH سليم');
    } else if (kind === 'mp4') {
      quality = Number(rawUrl.match(/(\d{3,4})p/)?.[1] ?? 0) || 720;
      notes.push('ملف فيديو مباشر');
    } else {
      const xfo = res.headers.get('x-frame-options');
      const csp = res.headers.get('content-security-policy');
      const blocked = (xfo && /deny|sameorigin/i.test(xfo)) || (csp && /frame-ancestors\s+(?!\*)/i.test(csp));
      embedAllowed = !blocked;
      if (blocked) return { ...empty, httpStatus, contentType, latencyMs: latency, error: 'الصفحة تمنع التضمين (X-Frame-Options/CSP)' };
      quality = 480;
      notes.push('صفحة قابلة للتضمين');
    }

    const kindBonus = kind === 'hls' ? 60 : kind === 'dash' ? 50 : kind === 'mp4' ? 40 : 0;
    const ads = adLoadFor(policy.host);
    const rank = (quality ?? 0) * 10 + kindBonus - Math.min(Math.round(latency / 50), 40) - ads * 60;

    return { ok: true, kind, httpStatus, contentType, latencyMs: latency, quality, embedAllowed, ads, rank, notes };
  } catch (e) {
    return { ...empty, error: `فشل الاتصال: ${(e as Error).message}` };
  }
}
