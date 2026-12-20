import { app } from 'electron';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS books (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  author       TEXT NOT NULL DEFAULT '',
  format       TEXT NOT NULL DEFAULT 'txt',
  stored_path  TEXT NOT NULL,
  encoding     TEXT NOT NULL DEFAULT 'UTF-8',
  added_at     TEXT NOT NULL,
  last_read_at TEXT
);

CREATE TABLE IF NOT EXISTS chapters (
  book_id      TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  idx          INTEGER NOT NULL,
  title        TEXT NOT NULL,
  start_offset INTEGER NOT NULL,
  end_offset   INTEGER NOT NULL,
  PRIMARY KEY (book_id, idx)
);

CREATE TABLE IF NOT EXISTS progress (
  book_id      TEXT PRIMARY KEY REFERENCES books(id) ON DELETE CASCADE,
  chapter_idx  INTEGER NOT NULL DEFAULT 0,
  char_offset  INTEGER NOT NULL DEFAULT 0,
  updated_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

let database: DatabaseSync | null = null;

/** 打开 userData/library.db（首次调用时建表），之后复用同一连接。 */
export function getDb(): DatabaseSync {
  if (database) return database;

  const db = new DatabaseSync(path.join(app.getPath('userData'), 'library.db'));
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);

  database = db;
  return db;
}

export function closeDb(): void {
  database?.close();
  database = null;
}
