/**
 * Seeds verified playback sources for the Internet Archive public-domain titles.
 * Each URL goes through the same verification pipeline the admin panel uses.
 */
import fs from 'node:fs';
import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import { verifySource } from '../lib/sources';

const dbPath = process.env.MOVIXA_DB || 'data/movixa.db';
const db = new Database(dbPath);
db.exec(fs.readFileSync('db/schema.sql', 'utf8'));

const sources = JSON.parse(fs.readFileSync('content/archive-sources.json', 'utf8')) as Record<
  string,
  { url: string; basis: 'public-domain'; note: string; file: string; size: number }
>;

const insert = db.prepare(`
  INSERT INTO sources (id, title_id, episode_id, kind, url, provider, license_basis, license_note, embed_allowed,
    status, http_status, content_type, latency_ms, quality, rank, last_error, last_checked_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))
  ON CONFLICT(title_id, episode_id, url) DO UPDATE SET status=excluded.status, rank=excluded.rank,
    quality=excluded.quality, latency_ms=excluded.latency_ms, last_error=excluded.last_error, last_checked_at=datetime('now')
`);

let ok = 0;
let failed = 0;
for (const [titleId, s] of Object.entries(sources)) {
  const exists = db.prepare('SELECT 1 FROM titles WHERE id = ?').get(titleId);
  if (!exists) {
    console.log('  ! missing title', titleId);
    continue;
  }
  const r = await verifySource(s.url, s.basis, s.note);
  insert.run(
    crypto.randomUUID(),
    titleId,
    null,
    r.kind ?? 'mp4',
    s.url,
    'archive.org',
    s.basis,
    s.note,
    r.embedAllowed ? 1 : 0,
    r.ok ? 'ok' : 'broken',
    r.httpStatus ?? null,
    r.contentType ?? null,
    r.latencyMs ?? null,
    r.quality ?? null,
    r.rank,
    r.error ?? null
  );
  if (r.ok) ok++;
  else {
    failed++;
    console.log('  ! failed', titleId, r.error);
  }
  await new Promise((res) => setTimeout(res, 120));
}

const stats = db.prepare("SELECT status, count(*) c FROM sources GROUP BY status").all();
console.log('sources ok:', ok, 'failed:', failed, JSON.stringify(stats));
