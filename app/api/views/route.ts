import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/** POST /api/views — records a real play, used later for «الأكثر مشاهدة». */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { titleId?: string; episodeId?: string | null } | null;
  if (!body?.titleId) return NextResponse.json({ error: 'titleId مطلوب' }, { status: 400 });
  db().prepare('INSERT INTO views (title_id, episode_id) VALUES (?,?)').run(body.titleId, body.episodeId ?? null);
  return NextResponse.json({ ok: true });
}
