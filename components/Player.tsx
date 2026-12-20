'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { embedUrlFor } from '@/lib/sources';

export type PlaySource = {
  id: string;
  kind: 'mp4' | 'hls' | 'dash' | 'iframe';
  url: string;
  quality: number | null;
  provider: string | null;
  license_basis: string;
};

const KIND_LABEL: Record<string, string> = { mp4: 'MP4 مباشر', hls: 'HLS', dash: 'DASH', iframe: 'مشغّل مضمّن' };

export default function Player({
  titleId,
  poster,
  sources,
  episodeId = null,
  nextHref = null,
}: {
  titleId: string;
  poster: string;
  sources: PlaySource[];
  episodeId?: string | null;
  nextHref?: string | null;
}) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const recorded = useRef(false);
  const source = sources[idx];
  const posKey = `movixa:pos:${titleId}:${episodeId ?? 'main'}`;

  const recordView = () => {
    if (recorded.current) return;
    recorded.current = true;
    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titleId, episodeId }),
    }).catch(() => {});
    // A play is counted separately from a page view, and survives redeploys (Postgres).
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: window.location.pathname, titleId, kind: 'play' }),
      keepalive: true,
    }).catch(() => {});
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source || source.kind === 'iframe') return;
    setError(null);

    const saved = Number(localStorage.getItem(posKey) || 0);
    const onMeta = () => {
      if (saved > 5 && saved < video.duration - 10) video.currentTime = saved;
    };
    const onTime = () => {
      if (video.currentTime > 5) localStorage.setItem(posKey, String(Math.floor(video.currentTime)));
    };
    const onErr = () => setError('تعذّر تشغيل هذا المصدر. جرّب مصدرًا آخر من القائمة.');
    const onEnded = () => {
      if (nextHref) router.push(nextHref);
    };
    video.addEventListener('ended', onEnded);

    video.addEventListener('loadedmetadata', onMeta);
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('error', onErr);

    let hls: { destroy: () => void } | null = null;
    if (source.kind === 'hls' && !video.canPlayType('application/vnd.apple.mpegurl')) {
      import('hls.js')
        .then(({ default: Hls }) => {
          if (!Hls.isSupported()) {
            setError('المتصفح لا يدعم HLS. جرّب مصدر MP4.');
            return;
          }
          const instance = new Hls({ enableWorker: true });
          instance.loadSource(source.url);
          instance.attachMedia(video);
          hls = instance as unknown as { destroy: () => void };
        })
        .catch(() => setError('تعذّر تحميل مشغّل HLS.'));
    }

    return () => {
      video.removeEventListener('loadedmetadata', onMeta);
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('error', onErr);
      video.removeEventListener('ended', onEnded);
      hls?.destroy();
    };
  }, [source, posKey]);

  if (!source) return null;

  const embed = source.kind === 'iframe' ? embedUrlFor(source.url) ?? source.url : null;

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border border-line bg-black">
        {embed ? (
          <iframe
            src={embed}
            title="MOVIXA player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            className="aspect-video w-full"
          />
        ) : (
          <video
            ref={videoRef}
            controls
            playsInline
            preload="metadata"
            poster={poster}
            src={source.kind === 'mp4' ? source.url : undefined}
            onPlay={recordView}
            className="aspect-video w-full bg-black"
          />
        )}
        {error ? (
          <div className="absolute inset-x-0 bottom-0 bg-brand/90 px-4 py-2 text-[12.5px] text-white">{error}</div>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-muted">المصادر ({sources.length}):</span>
        {sources.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setIdx(i)}
            className={`rounded-full border px-3 py-1.5 text-[11.5px] transition ${
              i === idx ? 'border-brand/60 bg-brand/15 text-brand' : 'border-line bg-white/[0.04] text-muted hover:text-fog'
            }`}
          >
            {KIND_LABEL[s.kind] ?? s.kind}
            {s.quality ? ` · ${s.quality}p` : ''}
            {i === 0 ? ' · الأفضل' : ''}
          </button>
        ))}
      </div>
    </div>
  );
}
