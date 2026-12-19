import { NextResponse } from 'next/server';
import { db, type SourceRow } from '@/lib/db';
import { currentAdmin } from '@/lib/auth';
import { verifySource, type LicenseBasis } from '@/lib/sources';
import crypto from 'node:crypto';

/** GET /api/sources?titleId=...&episodeId=... — public: only verified, working sources, best first. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const titleId = url.searchParams.get('titleId');
  if (!titleId) return NextResponse.json({ error: 'titleId مطلوب' }, { status: 400 });
  const episodeId = url.searchParams.get('episodeId');
  const rows = db()
    .prepare(
      `SELECT id, kind, url, provider, license_basis, quality, latency_ms, rank, status
       FROM sources WHERE title_id = ? AND status = 'ok' AND (episode_id IS ? OR episode_id IS NULL)
       ORDER BY rank DESC`
    )
    .all(titleId, episodeId) as Pick<SourceRow, 'id' | 'kind' | 'url' | 'provider' | 'license_basis' | 'quality' | 'latency_ms' | 'rank' | 'status'>[];
  return NextResponse.json({ count: rows.length, sources: rows });
}

/** POST /api/sources — admin: verify before storing. A failing source is never saved as playable. */
export async function POST(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: 'غير مصرّح' }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | { titleId?: string; episodeId?: string | null; url?: string; basis?: LicenseBasis; licenseNote?: string }
    | null;
  if (!body?.titleId || !body.url || !body.basis) {
    return NextResponse.json({ error: 'titleId و url و basis مطلوبة' }, { status: 400 });
  }

  const result = await verifySource(body.url, body.basis, body.licenseNote);
  const id = crypto.randomUUID();
  const status = result.ok ? 'ok' : 'rejected';

  db()
    .prepare(
      `INSERT INTO sources (id, title_id, episode_id, kind, url, provider, license_basis, license_note, embed_allowed,
        status, http_status, content_type, latency_ms, quality, rank, last_error, last_checked_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))
       ON CONFLICT(title_id, episode_id, url) DO UPDATE SET status=excluded.status, rank=excluded.rank,
         quality=excluded.quality, latency_ms=excluded.latency_ms, last_error=excluded.last_error,
         last_checked_at=datetime('now')`
    )
    .run(
      id,
      body.titleId,
      body.episodeId ?? null,
      result.kind ?? 'iframe',
      body.url,
      new URL(body.url).hostname.replace(/^www\./, ''),
      body.basis,
      body.licenseNote ?? null,
      result.embedAllowed ? 1 : 0,
      status,
      result.httpStatus ?? null,
      result.contentType ?? null,
      result.latencyMs ?? null,
      result.quality ?? null,
      result.rank,
      result.error ?? null
    );

  return NextResponse.json({ saved: result.ok, status, result }, { status: result.ok ? 201 : 422 });
}
