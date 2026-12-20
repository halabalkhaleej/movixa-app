'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/** Counts one page view per path per session. The server issues the session id. */
export function TrackView() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    const key = `movixa_viewed:${pathname}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* private mode: still count it */
    }
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pathname, kind: 'view' }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
  return null;
}
