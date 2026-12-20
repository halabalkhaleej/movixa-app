import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { db } from '@/lib/db';
import { recordVisit } from '@/lib/durable';

const COOKIE = 'movixa_sid';
const YEAR = 60 * 60 * 24 * 365;

/**
 * POST /api/track — counts a page view or a play.
 *
 * A visitor is a random session id kept in a first-party cookie; nothing else about them is stored.
 * Rows go to Postgres as well as the local store, because the local store is wiped on every deploy.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { path?: string; titleId?: string | null; kind?: string } | null;
  if (!body?.path) return NextResponse.json({ error: 'path مطلوب' }, { status: 400 });
  const kind = body.kind === 'play' ? 'play' : 'view';
  const cookieHeader = req.headers.get('cookie') ?? '';
  const existing = /(?:^|;\s*)movixa_sid=([A-Za-z0-9-]{8,})/.exec(cookieHeader)?.[1];
  const sessionId = existing ?? randomUUID();
  const id = randomUUID();
  const createdAt = new Date().toISOString();

  try {
    db()
      .prepare('INSERT OR IGNORE INTO visits (id, path, title_id, session_id, kind, created_at) VALUES (?,?,?,?,?,?)')
      .run(id, body.path.slice(0, 200), body.titleId ?? null, sessionId, kind, createdAt);
  } catch {
    /* counting must never break a page */
  }
  await recordVisit({ id, path: body.path.slice(0, 200), title_id: body.titleId ?? null, session_id: sessionId, kind, created_at: createdAt });

  const res = NextResponse.json({ ok: true });
  if (!existing) {
    res.cookies.set(COOKIE, sessionId, { httpOnly: true, sameSite: 'lax', maxAge: YEAR, path: '/' });
  }
  return res;
}
