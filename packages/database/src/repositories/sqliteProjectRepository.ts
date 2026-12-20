import type { Project } from '@codeflow/shared';
import type { SqliteDatabase } from '../sqliteDatabase.js';

interface ProjectRow extends Record<string, unknown> {
  id: string;
  name: string;
  workspace_uri: string;
  created_at: number;
  updated_at: number;
  archived: number;
}

function mapProjectRow(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    workspaceUri: row.workspace_uri,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    archived: row.archived === 1,
  };
}

export class SqliteProjectRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findAll(): Promise<Project[]> {
    const rows = this.db.queryAll<ProjectRow>(
      'SELECT id, name, workspace_uri, created_at, updated_at, archived FROM projects ORDER BY updated_at DESC',
    );
    return rows.map(mapProjectRow);
  }

  async findById(id: string): Promise<Project | null> {
    const row = this.db.queryOne<ProjectRow>(
      'SELECT id, name, workspace_uri, created_at, updated_at, archived FROM projects WHERE id = ?',
      [id],
    );
    return row ? mapProjectRow(row) : null;
  }

  async findByWorkspaceUri(workspaceUri: string): Promise<Project | null> {
    const row = this.db.queryOne<ProjectRow>(
      'SELECT id, name, workspace_uri, created_at, updated_at, archived FROM projects WHERE workspace_uri = ?',
      [workspaceUri],
    );
    return row ? mapProjectRow(row) : null;
  }

  async save(project: Project): Promise<void> {
    await this.db.execute(
      `INSERT INTO projects (id, name, workspace_uri, created_at, updated_at, archived)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         workspace_uri = excluded.workspace_uri,
         updated_at = excluded.updated_at,
         archived = excluded.archived`,
      [
        project.id,
        project.name,
        project.workspaceUri,
        project.createdAt,
        project.updatedAt,
        project.archived ? 1 : 0,
      ],
    );
  }
}
