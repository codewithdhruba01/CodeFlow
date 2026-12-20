import { generateId } from '@codeflow/shared';
import type { SqliteDatabase } from '../sqliteDatabase.js';

export type SyncEntityType = 'project' | 'task' | 'work_session' | 'session_segment';
export type SyncOperation = 'upsert' | 'delete';

export interface SyncQueueItem {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  operation: SyncOperation;
  createdAt: number;
  retryCount: number;
}

interface SyncQueueRow extends Record<string, unknown> {
  id: string;
  entity_type: string;
  entity_id: string;
  operation: string;
  created_at: number;
  retry_count: number;
}

function mapRow(row: SyncQueueRow): SyncQueueItem {
  return {
    id: row.id,
    entityType: row.entity_type as SyncEntityType,
    entityId: row.entity_id,
    operation: row.operation as SyncOperation,
    createdAt: row.created_at,
    retryCount: row.retry_count,
  };
}

export class SqliteSyncQueueRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async enqueue(entityType: SyncEntityType, entityId: string, operation: SyncOperation): Promise<void> {
    await this.db.execute(
      `INSERT INTO sync_queue (id, entity_type, entity_id, operation, created_at, retry_count)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [generateId(), entityType, entityId, operation, Date.now()],
    );
  }

  async listPending(limit = 50): Promise<SyncQueueItem[]> {
    const rows = this.db.queryAll<SyncQueueRow>(
      'SELECT id, entity_type, entity_id, operation, created_at, retry_count FROM sync_queue ORDER BY created_at ASC LIMIT ?',
      [limit],
    );
    return rows.map(mapRow);
  }

  async markDone(id: string): Promise<void> {
    await this.db.execute('DELETE FROM sync_queue WHERE id = ?', [id]);
  }

  async incrementRetry(id: string): Promise<void> {
    await this.db.execute(
      'UPDATE sync_queue SET retry_count = retry_count + 1 WHERE id = ?',
      [id],
    );
  }
}
