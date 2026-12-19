'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { db, persistSources, type SourceRow } from '@/lib/db';
import { createSession, currentAdmin, ensureAdmin, verifyPassword, SESSION_COOKIE } from '@/lib/auth';
import { verifySource, type LicenseBasis } from '@/lib/sources';

export async function loginAction(formData: FormData) {
  ensureAdmin();
  const username = String(formData.get('username') || '');
  const password = String(formData.get('password') || '');
  const user = db().prepare('SELECT id, password_hash FROM admin_users WHERE username = ?').get(username) as
    | { id: string; password_hash: string }
    | undefined;
  if (!user || !verifyPassword(password, user.password_hash)) {
    redirect('/admin?error=1');
  }
  const { token, maxAge } = createSession(user.id);
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', maxAge, path: '/' });
  redirect('/admin');
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect('/admin');
}

export async function addSourceAction(formData: FormData) {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin?error=1');

  const titleId = String(formData.get('titleId') || '');
  const url = String(formData.get('url') || '').trim();
  const basis = String(formData.get('basis') || 'public-domain') as LicenseBasis;
  const licenseNote = String(formData.get('licenseNote') || '').trim();
  const episodeId = String(formData.get('episodeId') || '').trim() || null;

  if (!titleId || !url) redirect('/admin?msg=missing');

  const result = await verifySource(url, basis, licenseNote);
  const status = result.ok ? 'ok' : 'rejected';
  db()
    .prepare(
      `INSERT INTO sources (id, title_id, episode_id, kind, url, provider, license_basis, license_note, embed_allowed,
        status, http_status, content_type, latency_ms, quality, rank, last_error, last_checked_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))
       ON CONFLICT(title_id, episode_id, url) DO UPDATE SET status=excluded.status, rank=excluded.rank,
         quality=excluded.quality, latency_ms=excluded.latency_ms, last_error=excluded.last_error, last_checked_at=datetime('now')`
    )
    .run(
      crypto.randomUUID(),
      titleId,
      episodeId,
      result.kind ?? 'iframe',
      url,
      new URL(url).hostname.replace(/^www\./, ''),
      basis,
      licenseNote || null,
      result.embedAllowed ? 1 : 0,
      status,
      result.httpStatus ?? null,
      result.contentType ?? null,
      result.latencyMs ?? null,
      result.quality ?? null,
      result.rank,
      result.error ?? null
    );

  await persistSources();
  revalidatePath('/admin');
  redirect(`/admin?msg=${result.ok ? 'saved' : 'rejected'}`);
}

export async function recheckAction(formData: FormData) {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin?error=1');
  const id = String(formData.get('id') || '');
  const row = db().prepare('SELECT * FROM sources WHERE id = ?').get(id) as SourceRow | undefined;
  if (!row) redirect('/admin?msg=missing');

  const result = await verifySource(row.url, row.license_basis as LicenseBasis, row.license_note ?? undefined);
  db()
    .prepare(
      `UPDATE sources SET status=?, http_status=?, content_type=?, latency_ms=?, quality=?, rank=?, last_error=?,
       last_checked_at=datetime('now') WHERE id=?`
    )
    .run(result.ok ? 'ok' : 'broken', result.httpStatus ?? null, result.contentType ?? null, result.latencyMs ?? null, result.quality ?? null, result.rank, result.error ?? null, id);
  db()
    .prepare('INSERT INTO source_checks (source_id, ok, http_status, latency_ms, error) VALUES (?,?,?,?,?)')
    .run(id, result.ok ? 1 : 0, result.httpStatus ?? null, result.latencyMs ?? null, result.error ?? null);

  revalidatePath('/admin');
  redirect('/admin?msg=checked');
}

export async function recheckAllAction() {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin?error=1');
  const rows = db().prepare("SELECT * FROM sources WHERE status IN ('ok','broken')").all() as SourceRow[];
  for (const row of rows.slice(0, 40)) {
    const result = await verifySource(row.url, row.license_basis as LicenseBasis, row.license_note ?? undefined);
    db()
      .prepare(
        `UPDATE sources SET status=?, check_status=?, http_status=?, content_type=?, latency_ms=?, quality=?, rank=?, last_error=?,
         last_checked_at=datetime('now') WHERE id=?`
      )
      .run(result.ok ? 'ok' : 'broken', result.ok ? 'ok' : 'broken', result.httpStatus ?? null, result.contentType ?? null, result.latencyMs ?? null, result.quality ?? null, result.rank, result.error ?? null, row.id);
    db()
      .prepare('INSERT INTO source_checks (source_id, ok, http_status, latency_ms, error) VALUES (?,?,?,?,?)')
      .run(row.id, result.ok ? 1 : 0, result.httpStatus ?? null, result.latencyMs ?? null, result.error ?? null);
  }
  await persistSources();
  revalidatePath('/admin');
  redirect(`/admin?msg=rechecked&n=${rows.length}`);
}

export async function discoverAction(formData: FormData) {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin?error=1');
  const titleId = String(formData.get('titleId') || '');
  const row = db().prepare('SELECT id, title, year FROM titles WHERE id = ?').get(titleId) as
    | { id: string; title: string; year: number | null }
    | undefined;
  if (!row) redirect('/admin?msg=missing');

  const { discoverInternetArchive } = await import('@/lib/discovery');
  const candidates = await discoverInternetArchive(row.title, row.year);
  let saved = 0;
  for (const c of candidates.slice(0, 4)) {
    if (!c.verify.ok) continue;
    db()
      .prepare(
        `INSERT INTO sources (id, title_id, episode_id, kind, url, provider, license_basis, license_note, embed_allowed,
          status, http_status, content_type, latency_ms, quality, rank, last_error, last_checked_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))
         ON CONFLICT(title_id, episode_id, url) DO UPDATE SET status=excluded.status, rank=excluded.rank,
           quality=excluded.quality, latency_ms=excluded.latency_ms, last_checked_at=datetime('now')`
      )
      .run(
        crypto.randomUUID(),
        row.id,
        null,
        c.kind === 'embed' ? 'iframe' : (c.verify.kind ?? 'mp4'),
        c.playUrl,
        c.provider,
        c.basis,
        `${c.license} · ${c.pageUrl}`,
        c.verify.embedAllowed ? 1 : 0,
        'ok',
        c.verify.httpStatus ?? null,
        c.verify.contentType ?? null,
        c.verify.latencyMs ?? null,
        c.verify.quality ?? null,
        c.verify.rank,
        null
      );
    saved++;
  }
  await persistSources();
  revalidatePath('/admin');
  redirect(`/admin?msg=discovered&n=${saved}`);
}

/** Enable or stop a source. A stopped source is never served to the player, whatever its check status. */
export async function toggleSourceAction(formData: FormData) {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin?error=1');
  const id = String(formData.get('id') || '');
  const row = db().prepare('SELECT id, enabled FROM sources WHERE id = ?').get(id) as { id: string; enabled: number } | undefined;
  if (!row) redirect('/admin?msg=missing');
  db().prepare('UPDATE sources SET enabled = ?, disabled_reason = ? WHERE id = ?').run(
    row.enabled ? 0 : 1,
    row.enabled ? 'أوقفه المشرف' : null,
    id
  );
  await persistSources();
  revalidatePath('/admin');
  revalidatePath('/watch');
  redirect(`/admin?msg=${row.enabled ? 'stopped' : 'enabled'}`);
}

/** Make one source the primary for its title/episode; the rest of that target become fallbacks. */
export async function setPrimaryAction(formData: FormData) {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin?error=1');
  const id = String(formData.get('id') || '');
  const row = db().prepare('SELECT id, title_id, episode_id FROM sources WHERE id = ?').get(id) as
    | { id: string; title_id: string; episode_id: string | null }
    | undefined;
  if (!row) redirect('/admin?msg=missing');
  const tx = db().transaction(() => {
    db()
      .prepare(
        `UPDATE sources SET role = 'fallback'
         WHERE title_id = ? AND ((episode_id IS NULL AND ? IS NULL) OR episode_id = ?)`
      )
      .run(row.title_id, row.episode_id, row.episode_id);
    db().prepare("UPDATE sources SET role = 'primary' WHERE id = ?").run(row.id);
  });
  await persistSources();
  tx();
  revalidatePath('/admin');
  revalidatePath('/watch');
  redirect('/admin?msg=primary');
}

export async function deleteSourceAction(formData: FormData) {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin?error=1');
  const id = String(formData.get('id') || '');
  await persistSources();
  db().prepare('DELETE FROM sources WHERE id = ?').run(id);
  revalidatePath('/admin');
  revalidatePath('/watch');
  redirect('/admin?msg=deleted');
}

/** Edit the URL and the rights evidence. A changed URL is re-verified before it can stay enabled. */
export async function editSourceAction(formData: FormData) {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin?error=1');
  const id = String(formData.get('id') || '');
  const url = String(formData.get('url') || '').trim();
  const rightsEvidence = String(formData.get('rightsEvidence') || '').trim();
  const rightsUrl = String(formData.get('rightsUrl') || '').trim();
  const row = db().prepare('SELECT * FROM sources WHERE id = ?').get(id) as SourceRow | undefined;
  if (!row || !url) redirect('/admin?msg=missing');

  if (url !== row.url) {
    const result = await verifySource(url, row.license_basis as LicenseBasis, rightsEvidence || row.license_note || undefined);
    db()
      .prepare(
        `UPDATE sources SET url=?, provider=?, kind=?, rights_evidence=?, rights_url=?, status=?, check_status=?,
         http_status=?, content_type=?, latency_ms=?, quality=?, rank=?, last_error=?, last_checked_at=datetime('now'),
         enabled=? WHERE id=?`
      )
      .run(
        url,
        new URL(url).hostname.replace(/^www\./, ''),
        result.kind ?? row.kind,
        rightsEvidence || row.rights_evidence,
        rightsUrl || row.rights_url,
        result.ok ? 'ok' : 'rejected',
        result.ok ? 'ok' : 'broken',
        result.httpStatus ?? null,
        result.contentType ?? null,
        result.latencyMs ?? null,
        result.quality ?? null,
        result.rank,
        result.error ?? null,
        result.ok ? row.enabled : 0,
        id
      );
  } else {
    db()
      .prepare('UPDATE sources SET rights_evidence=?, rights_url=? WHERE id=?')
      .run(rightsEvidence || row.rights_evidence, rightsUrl || row.rights_url, id);
  }
  await persistSources();
  revalidatePath('/admin');
  revalidatePath('/watch');
  redirect('/admin?msg=edited');
}
