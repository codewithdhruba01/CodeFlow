import type { Task, TaskPriority, TaskStatus } from '@codeflow/shared';
import type { SqliteDatabase } from '../sqliteDatabase.js';

interface TaskRow extends Record<string, unknown> {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  tags: string;
  due_date: number | null;
  total_duration: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

function parseTags(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === 'string') : [];
  } catch {
    return [];
  }
}

function mapTaskRow(row: TaskRow): Task {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    tags: parseTags(row.tags),
    dueDate: row.due_date ?? undefined,
    totalDuration: row.total_duration,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at ?? undefined,
  };
}

export class SqliteTaskRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findByProjectId(projectId: string): Promise<Task[]> {
    const rows = this.db.queryAll<TaskRow>(
      `SELECT id, project_id, title, description, status, priority, tags, due_date,
              total_duration, created_at, updated_at, deleted_at
       FROM tasks
       WHERE project_id = ? AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [projectId],
    );
    return rows.map(mapTaskRow);
  }

  async findById(id: string): Promise<Task | null> {
    const row = this.db.queryOne<TaskRow>(
      `SELECT id, project_id, title, description, status, priority, tags, due_date,
              total_duration, created_at, updated_at, deleted_at
       FROM tasks
       WHERE id = ? AND deleted_at IS NULL`,
      [id],
    );
    return row ? mapTaskRow(row) : null;
  }

  async save(task: Task): Promise<void> {
    await this.db.execute(
      `INSERT INTO tasks (
         id, project_id, title, description, status, priority, tags,
         due_date, total_duration, created_at, updated_at, deleted_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         project_id = excluded.project_id,
         title = excluded.title,
         description = excluded.description,
         status = excluded.status,
         priority = excluded.priority,
         tags = excluded.tags,
         due_date = excluded.due_date,
         total_duration = excluded.total_duration,
         updated_at = excluded.updated_at,
         deleted_at = excluded.deleted_at`,
      [
        task.id,
        task.projectId,
        task.title,
        task.description,
        task.status,
        task.priority,
        JSON.stringify(task.tags),
        task.dueDate ?? null,
        task.totalDuration,
        task.createdAt,
        task.updatedAt,
        task.deletedAt ?? null,
      ],
    );
  }
}
