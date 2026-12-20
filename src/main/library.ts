import { app, dialog, type BrowserWindow, type OpenDialogOptions } from 'electron';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Book, ImportBooksResult } from '../shared/api';
import { getDb } from './db';

const LIBRARY_FOLDER = 'library';

interface BookRow {
  id: string;
  title: string;
  author: string;
  format: string;
  stored_path: string;
  encoding: string;
  added_at: string;
  last_read_at: string | null;
}

function toBook(row: BookRow): Book {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    format: row.format,
    storedPath: row.stored_path,
    encoding: row.encoding,
    addedAt: row.added_at,
    lastReadAt: row.last_read_at,
  };
}

function userDataDir(): string {
  return app.getPath('userData');
}

function libraryDir(): string {
  return path.join(userDataDir(), LIBRARY_FOLDER);
}

/** 把 books.stored_path（相对 userData 的路径）解析成绝对路径。 */
export function resolveStoredPath(storedPath: string): string {
  return path.resolve(userDataDir(), storedPath);
}

function makeStoredPath(id: string, format: string): string {
  return `${LIBRARY_FOLDER}/${id}.${format}`;
}

async function hashFile(filePath: string): Promise<string> {
  const buffer = await fs.readFile(filePath);
  return createHash('sha256').update(buffer).digest('hex');
}

let legacyMigration: Promise<void> | null = null;

/**
 * 一次性迁移：把上一版 library.json 中的书籍记录导入 SQLite。
 * 迁移完成后把旧索引改名为 library.json.migrated，避免重复处理。
 */
function ensureLegacyMigrated(): Promise<void> {
  if (!legacyMigration) {
    legacyMigration = migrateLegacyIndex().catch((error: unknown) => {
      legacyMigration = null;
      throw error;
    });
  }
  return legacyMigration;
}

async function migrateLegacyIndex(): Promise<void> {
  const db = getDb();
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM books').get() as
    | { count: number }
    | undefined;
  if (Number(countRow?.count ?? 0) > 0) return;

  const legacyIndex = path.join(libraryDir(), 'library.json');
  let parsed: unknown;
  try {
    parsed = JSON.parse(await fs.readFile(legacyIndex, 'utf8'));
  } catch {
    return;
  }
  if (!Array.isArray(parsed)) return;

  const insert = db.prepare(
    `INSERT OR IGNORE INTO books
       (id, title, author, format, stored_path, encoding, added_at, last_read_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  let migrated = 0;
  for (const item of parsed) {
    if (typeof item !== 'object' || item === null) continue;
    const legacy = item as Record<string, unknown>;
    if (typeof legacy.id !== 'string' || typeof legacy.title !== 'string') continue;

    const storedPath = makeStoredPath(legacy.id, 'txt');
    try {
      await fs.access(resolveStoredPath(storedPath));
    } catch {
      continue; // 正文副本已丢失，跳过
    }

    insert.run(
      legacy.id,
      legacy.title,
      '',
      'txt',
      storedPath,
      typeof legacy.encoding === 'string' ? legacy.encoding : 'UTF-8',
      typeof legacy.addedAt === 'string' ? legacy.addedAt : new Date().toISOString(),
      null,
    );
    migrated += 1;
  }

  if (migrated > 0) {
    try {
      await fs.rename(legacyIndex, `${legacyIndex}.migrated`);
    } catch {
      // 旧索引改名失败不影响已写入数据库的数据
    }
  }
}

/**
 * 解码 TXT 内容：优先看 BOM，再尝试严格 UTF-8，失败则按 GB18030（兼容 GBK/GB2312）解码。
 */
function decodeText(buffer: Buffer): { text: string; encoding: string } {
  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return { text: new TextDecoder('utf-8').decode(buffer.subarray(3)), encoding: 'UTF-8' };
  }
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    return { text: new TextDecoder('utf-16le').decode(buffer.subarray(2)), encoding: 'UTF-16 LE' };
  }
  if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
    return { text: new TextDecoder('utf-16be').decode(buffer.subarray(2)), encoding: 'UTF-16 BE' };
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(buffer), encoding: 'UTF-8' };
  } catch {
    return { text: new TextDecoder('gb18030').decode(buffer), encoding: 'GB18030' };
  }
}

export async function listBooks(): Promise<Book[]> {
  await ensureLegacyMigrated();
  const rows = getDb()
    .prepare(
      `SELECT id, title, author, format, stored_path, encoding, added_at, last_read_at
         FROM books
        ORDER BY added_at DESC`,
    )
    .all() as unknown as BookRow[];
  return rows.map(toBook);
}

export async function importBooks(parent?: BrowserWindow): Promise<ImportBooksResult> {
  const result: ImportBooksResult = {
    canceled: false,
    imported: [],
    duplicates: [],
    errors: [],
  };

  const options: OpenDialogOptions = {
    title: '选择要导入的 TXT 书籍',
    buttonLabel: '导入',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'TXT 文本', extensions: ['txt'] }],
  };
  const selection = parent
    ? await dialog.showOpenDialog(parent, options)
    : await dialog.showOpenDialog(options);

  if (selection.canceled || selection.filePaths.length === 0) {
    result.canceled = true;
    return result;
  }

  const existing = await listBooks();
  const existingByHash = new Map<string, Book>();
  for (const book of existing) {
    try {
      existingByHash.set(await hashFile(resolveStoredPath(book.storedPath)), book);
    } catch {
      // 正文副本丢失时忽略，不影响其他书去重
    }
  }

  const db = getDb();
  const insertBook = db.prepare(
    `INSERT INTO books
       (id, title, author, format, stored_path, encoding, added_at, last_read_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  for (const filePath of selection.filePaths) {
    const fileName = path.basename(filePath);
    try {
      const raw = await fs.readFile(filePath);
      const hash = createHash('sha256').update(raw).digest('hex');

      const duplicate = existingByHash.get(hash);
      if (duplicate) {
        result.duplicates.push(duplicate);
        continue;
      }

      const { text, encoding } = decodeText(raw);
      const id = randomUUID();
      const format = 'txt';
      const storedPath = makeStoredPath(id, format);
      const addedAt = new Date().toISOString();
      const title = path.basename(filePath, path.extname(filePath)).trim() || fileName;

      await fs.mkdir(libraryDir(), { recursive: true });
      await fs.writeFile(resolveStoredPath(storedPath), text, 'utf8');

      try {
        insertBook.run(id, title, '', format, storedPath, encoding, addedAt, null);
      } catch (error) {
        // 数据库写入失败时清理刚复制的正文副本
        await fs.rm(resolveStoredPath(storedPath), { force: true }).catch(() => undefined);
        throw error;
      }

      const book: Book = {
        id,
        title,
        author: '',
        format,
        storedPath,
        encoding,
        addedAt,
        lastReadAt: null,
      };
      existingByHash.set(hash, book);
      result.imported.push(book);
    } catch (error) {
      result.errors.push({
        fileName,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return result;
}
