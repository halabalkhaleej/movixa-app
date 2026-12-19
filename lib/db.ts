import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import catalog from '@/content/catalog.json';
import seedSources from '@/content/sources.json';
import type { Title } from '@/lib/catalog';

const DB_PATH = process.env.MOVIXA_DB || path.join(process.cwd(), 'data', 'movixa.db');

let _db: Database.Database | null = null;

export function db(): Database.Database {
  if (_db) return _db;
  let d: Database.Database;
  try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    d = new Database(DB_PATH);
  } catch {
    // Read-only host (serverless): fall back to an in-memory database that re-seeds itself.
    d = new Database(':memory:');
  }
  d.pragma('journal_mode = WAL');
  d.pragma('foreign_keys = ON');
  d.exec(fs.readFileSync(path.join(process.cwd(), 'db', 'schema.sql'), 'utf8'));
  migrate(d);
  _db = d;
  seed(d);
  return d;
}

/** Adds columns introduced after the first schema version, so an existing database keeps working. */
function migrate(d: Database.Database) {
  const cols = (d.prepare('PRAGMA table_info(sources)').all() as { name: string }[]).map((c) => c.name);
  const add = (name: string, ddl: string) => {
    if (!cols.includes(name)) d.exec(`ALTER TABLE sources ADD COLUMN ${name} ${ddl}`);
  };
  add('enabled', 'INTEGER NOT NULL DEFAULT 1');
  add('role', "TEXT NOT NULL DEFAULT 'fallback'");
  add('check_status', "TEXT NOT NULL DEFAULT 'unknown'");
  add('rights_evidence', 'TEXT');
  add('rights_url', 'TEXT');
  add('disabled_reason', 'TEXT');
  d.exec("UPDATE sources SET check_status = CASE status WHEN 'ok' THEN 'ok' WHEN 'broken' THEN 'broken' ELSE 'unknown' END WHERE check_status = 'unknown'");
  d.exec("UPDATE sources SET role = 'primary' WHERE id IN (SELECT id FROM sources s1 WHERE role='fallback' AND rank = (SELECT MAX(rank) FROM sources s2 WHERE s2.title_id = s1.title_id AND s2.episode_id IS s1.episode_id AND s2.enabled = 1))");
}

/** Loads the catalog snapshot into the database once. Safe to run on every boot. */
function seed(d: Database.Database) {
  const count = (d.prepare('SELECT count(*) AS c FROM titles').get() as { c: number }).c;
  if (count > 0) return;

  const titles = catalog.titles as Title[];
  const insertTitle = d.prepare(`
    INSERT OR REPLACE INTO titles (id, kind, title, title_original, year, countries, genres, rating, poster, backdrop,
      synopsis, synopsis_ar, runtime, provider, license, source_url)
    VALUES (@id, @kind, @title, @titleOriginal, @year, @countries, @genres, @rating, @poster, @backdrop,
      @synopsis, @synopsisAr, @runtime, @provider, @license, @sourceUrl)`);
  const insertSeason = d.prepare('INSERT OR REPLACE INTO seasons (id, title_id, number, episode_count) VALUES (?,?,?,?)');
  const insertEpisode = d.prepare(
    'INSERT OR REPLACE INTO episodes (id, title_id, season_number, number, name, airdate, runtime, summary) VALUES (?,?,?,?,?,?,?,?)'
  );

  const run = d.transaction((rows: Title[]) => {
    for (const t of rows) {
      insertTitle.run({
        id: t.id,
        kind: t.kind,
        title: t.title,
        titleOriginal: t.titleOriginal ?? null,
        year: t.year ?? null,
        countries: JSON.stringify(t.countries ?? []),
        genres: JSON.stringify(t.genres ?? []),
        rating: t.rating ?? null,
        poster: t.posterLocal || t.poster,
        backdrop: t.backdrop ?? null,
        synopsis: t.synopsis ?? null,
        synopsisAr: t.synopsisAr ?? null,
        runtime: t.runtime ?? null,
        provider: t.source?.provider ?? null,
        license: t.source?.license ?? null,
        sourceUrl: t.source?.url ?? null,
      });
      for (const s of t.seasons ?? []) {
        insertSeason.run(`${t.id}-s${s.number}`, t.id, s.number, s.episodes.length);
        for (const e of s.episodes) {
          insertEpisode.run(
            `${t.id}-s${s.number}e${e.number}`,
            t.id,
            s.number,
            e.number,
            e.name || null,
            e.airdate || null,
            e.runtime ?? null,
            e.summary || null
          );
        }
      }
    }
  });
  run(titles);

  // Restore the approved source set so a fresh instance starts with the same catalogue it was published with.
  const insertSource = d.prepare(`
    INSERT OR IGNORE INTO sources (id, title_id, episode_id, kind, url, provider, license_basis, license_note,
      embed_allowed, status, enabled, role, check_status, rights_evidence, rights_url, quality, rank, last_checked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))`);
  const sourceSeed = d.transaction(() => {
    for (const [titleId, entry] of Object.entries(seedSources as Record<string, { title: any[]; episodes: Record<string, any[]> }>)) {
      const rows: { item: any; episodeId: string | null }[] = [
        ...entry.title.map((item: any) => ({ item, episodeId: null })),
        ...Object.entries(entry.episodes).flatMap(([episodeId, items]) => items.map((item: any) => ({ item, episodeId }))),
      ];
      rows.forEach(({ item, episodeId }, index) => {
        insertSource.run(
          item.id || `${titleId}-${episodeId ?? 'main'}-${index}`,
          titleId,
          episodeId,
          item.kind ?? 'mp4',
          item.url,
          item.provider ?? null,
          item.license_basis ?? 'public-domain',
          'Restored from the published source set',
          item.kind === 'iframe' ? 1 : 0,
          'ok',
          1,
          index === 0 ? 'primary' : 'fallback',
          'ok',
          item.license_basis ?? 'public-domain',
          null,
          item.quality ?? null,
          item.rank ?? 1000 - index
        );
      });
    }
  });
  sourceSeed();
}

export type SourceRow = {
  id: string;
  title_id: string;
  episode_id: string | null;
  kind: 'mp4' | 'hls' | 'dash' | 'iframe';
  url: string;
  provider: string | null;
  license_basis: string;
  license_note: string | null;
  embed_allowed: number;
  status: 'ok' | 'broken' | 'rejected' | 'pending';
  enabled: number;
  role: 'primary' | 'fallback';
  check_status: 'ok' | 'broken' | 'unknown';
  rights_evidence: string | null;
  rights_url: string | null;
  disabled_reason: string | null;
  http_status: number | null;
  content_type: string | null;
  latency_ms: number | null;
  quality: number | null;
  rank: number;
  last_error: string | null;
  last_checked_at: string | null;
  added_at: string;
};

/* ---------------- durable mirror (Postgres) ---------------- */

let hydrated = false;

/** Restores the source set from Postgres when the local store is empty (a fresh deploy). */
export async function hydrateSources() {
  if (hydrated) return;
  hydrated = true;
  const { loadSourcesSnapshot, durableEnabled } = await import('@/lib/durable');
  if (!durableEnabled) return;
  const snapshot = await loadSourcesSnapshot();
  if (!snapshot?.length) return;
  const d = db();
  const localCount = (d.prepare('SELECT count(*) AS c FROM sources').get() as { c: number }).c;
  if (localCount > 0) return;
  const insert = d.prepare(`
    INSERT OR REPLACE INTO sources (id, title_id, episode_id, kind, url, provider, license_basis, license_note,
      embed_allowed, status, enabled, role, check_status, rights_evidence, rights_url, http_status, content_type,
      latency_ms, quality, rank, last_error, last_checked_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const tx = d.transaction(() => {
    for (const r of snapshot) {
      insert.run(
        r.id, r.title_id, r.episode_id, r.kind, r.url, r.provider, r.license_basis, r.license_note,
        r.kind === 'iframe' ? 1 : 0, r.status ?? 'ok', r.enabled ?? 1, r.role ?? 'fallback',
        r.check_status ?? 'ok', r.rights_evidence ?? null, r.rights_url ?? null, null, null,
        r.latency_ms ?? null, r.quality ?? null, r.rank ?? 0, r.last_error ?? null, r.last_checked_at ?? null
      );
    }
  });
  tx();
}

/** Mirrors the current source set to Postgres. Called after every admin change. */
export async function persistSources() {
  const { saveSourcesSnapshot, durableEnabled } = await import('@/lib/durable');
  if (!durableEnabled) return false;
  const rows = db().prepare('SELECT * FROM sources').all() as Record<string, unknown>[];
  return saveSourcesSnapshot(rows as never);
}
