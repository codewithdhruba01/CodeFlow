import type {
  SegmentType,
  SessionSegment,
  SessionStatus,
  WorkSession,
} from '@codeflow/shared';
import type { SqliteDatabase } from '../sqliteDatabase.js';

interface SessionRow extends Record<string, unknown> {
  id: string;
  task_id: string;
  started_at: number;
  ended_at: number | null;
  duration: number;
  status: string;
}

interface SegmentRow extends Record<string, unknown> {
  id: string;
  session_id: string;
  started_at: number;
  ended_at: number | null;
  segment_type: string;
}

function mapSessionRow(row: SessionRow): WorkSession {
  return {
    id: row.id,
    taskId: row.task_id,
    startedAt: row.started_at,
    endedAt: row.ended_at ?? undefined,
    duration: row.duration,
    status: row.status as SessionStatus,
  };
}

function mapSegmentRow(row: SegmentRow): SessionSegment {
  return {
    id: row.id,
    sessionId: row.session_id,
    startedAt: row.started_at,
    endedAt: row.ended_at ?? undefined,
    segmentType: row.segment_type as SegmentType,
  };
}

export class SqliteSessionRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async findById(id: string): Promise<WorkSession | null> {
    const row = this.db.queryOne<SessionRow>(
      'SELECT id, task_id, started_at, ended_at, duration, status FROM work_sessions WHERE id = ?',
      [id],
    );
    return row ? mapSessionRow(row) : null;
  }

  async findByTaskId(taskId: string): Promise<WorkSession[]> {
    const rows = this.db.queryAll<SessionRow>(
      'SELECT id, task_id, started_at, ended_at, duration, status FROM work_sessions WHERE task_id = ? ORDER BY started_at DESC',
      [taskId],
    );
    return rows.map(mapSessionRow);
  }

  async findOpenSessions(): Promise<WorkSession[]> {
    const rows = this.db.queryAll<SessionRow>(
      "SELECT id, task_id, started_at, ended_at, duration, status FROM work_sessions WHERE status != 'completed'",
    );
    return rows.map(mapSessionRow);
  }

  async saveSession(session: WorkSession): Promise<void> {
    await this.db.execute(
      `INSERT INTO work_sessions (id, task_id, started_at, ended_at, duration, status)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         task_id = excluded.task_id,
         started_at = excluded.started_at,
         ended_at = excluded.ended_at,
         duration = excluded.duration,
         status = excluded.status`,
      [
        session.id,
        session.taskId,
        session.startedAt,
        session.endedAt ?? null,
        session.duration,
        session.status,
      ],
    );
  }

  async deleteSession(sessionId: string): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.execute('DELETE FROM session_segments WHERE session_id = ?', [sessionId]);
      await this.db.execute('DELETE FROM work_sessions WHERE id = ?', [sessionId]);
    });
  }

  async findSegmentsBySessionId(sessionId: string): Promise<SessionSegment[]> {
    const rows = this.db.queryAll<SegmentRow>(
      'SELECT id, session_id, started_at, ended_at, segment_type FROM session_segments WHERE session_id = ? ORDER BY started_at ASC',
      [sessionId],
    );
    return rows.map(mapSegmentRow);
  }

  async saveSegment(segment: SessionSegment): Promise<void> {
    await this.db.execute(
      `INSERT INTO session_segments (id, session_id, started_at, ended_at, segment_type)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         session_id = excluded.session_id,
         started_at = excluded.started_at,
         ended_at = excluded.ended_at,
         segment_type = excluded.segment_type`,
      [
        segment.id,
        segment.sessionId,
        segment.startedAt,
        segment.endedAt ?? null,
        segment.segmentType,
      ],
    );
  }
}
