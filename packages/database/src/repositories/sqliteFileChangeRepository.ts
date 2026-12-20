import { generateId, type FileChangeType, type TaskFileChange } from '@codeflow/shared';
import type { SqliteDatabase } from '../sqliteDatabase.js';

interface FileChangeRow extends Record<string, unknown> {
  id: string;
  task_id: string;
  relative_path: string;
  change_type: string;
  updated_at: number;
}

function mapRow(row: FileChangeRow): TaskFileChange {
  return {
    id: row.id,
    taskId: row.task_id,
    relativePath: row.relative_path,
    changeType: row.change_type as FileChangeType,
    updatedAt: row.updated_at,
  };
}

export class SqliteFileChangeRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findByTaskId(taskId: string): Promise<TaskFileChange[]> {
    const rows = this.db.queryAll<FileChangeRow>(
      `SELECT id, task_id, relative_path, change_type, updated_at
       FROM task_file_changes
       WHERE task_id = ?
       ORDER BY updated_at DESC`,
      [taskId],
    );
    return rows.map(mapRow);
  }

  async recordChange(
    taskId: string,
    relativePath: string,
    changeType: FileChangeType,
    now = Date.now(),
  ): Promise<void> {
    const existing = this.db.queryOne<FileChangeRow>(
      `SELECT id, task_id, relative_path, change_type, updated_at
       FROM task_file_changes
       WHERE task_id = ? AND relative_path = ?`,
      [taskId, relativePath],
    );

    // Preserve 'A' when a newly created file is subsequently edited during the same task
    const nextType: FileChangeType =
      existing?.change_type === 'A' && changeType === 'M' ? 'A' : changeType;

    await this.db.execute(
      `INSERT INTO task_file_changes (id, task_id, relative_path, change_type, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(task_id, relative_path) DO UPDATE SET
         change_type = excluded.change_type,
         updated_at = excluded.updated_at`,
      [existing?.id ?? generateId(), taskId, relativePath, nextType, now],
    );
  }
}
