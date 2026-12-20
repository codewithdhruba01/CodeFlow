import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import { runMigrations } from './migrations.js';

export interface OpenSqliteOptions {
  /** Path to the SQLite file on disk. Omit for in-memory database (e.g. tests). */
  filePath?: string;
  /** Optional explicit path to sql-wasm.wasm (useful when bundled inside a VS Code extension). */
  wasmPath?: string;
}

export class SqliteDatabase {
  private inTransaction = false;

  private constructor(
    private readonly db: Database,
    private readonly filePath?: string,
  ) {}

  static async open(options: OpenSqliteOptions = {}): Promise<SqliteDatabase> {
    const SQL = await initSqlJs(
      options.wasmPath
        ? {
            locateFile: () => options.wasmPath!,
          }
        : undefined,
    );

    let initialBytes: Uint8Array | undefined;
    if (options.filePath) {
      try {
        const buf = await fs.readFile(options.filePath);
        initialBytes = new Uint8Array(buf);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw err;
        }
      }
    }

    const db = initialBytes ? new SQL.Database(initialBytes) : new SQL.Database();
    db.run('PRAGMA foreign_keys = ON;');
    const applied = runMigrations(db);

    const instance = new SqliteDatabase(db, options.filePath);
    if (applied > 0 || (options.filePath && !initialBytes)) {
      await instance.persist();
    }
    return instance;
  }

  queryAll<T extends Record<string, unknown>>(sql: string, params: SqlValue[] = []): T[] {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
    stmt.free();
    return rows;
  }

  queryOne<T extends Record<string, unknown>>(sql: string, params: SqlValue[] = []): T | null {
    const rows = this.queryAll<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params: SqlValue[] = []): Promise<void> {
    const stmt = this.db.prepare(sql);
    stmt.run(params);
    stmt.free();
    if (!this.inTransaction) {
      await this.persist();
    }
  }

  async transaction<T>(fn: () => Promise<T> | T): Promise<T> {
    if (this.inTransaction) {
      return await fn();
    }

    this.db.run('BEGIN IMMEDIATE;');
    this.inTransaction = true;
    try {
      const result = await fn();
      this.db.run('COMMIT;');
      this.inTransaction = false;
      await this.persist();
      return result;
    } catch (err) {
      this.db.run('ROLLBACK;');
      this.inTransaction = false;
      throw err;
    }
  }

  async persist(): Promise<void> {
    if (!this.filePath) {
      return;
    }
    const data = this.db.export();
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const tmpPath = `${this.filePath}.tmp`;
    await fs.writeFile(tmpPath, data);
    await fs.rename(tmpPath, this.filePath);
  }

  async close(): Promise<void> {
    await this.persist();
    this.db.close();
  }
}
