import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SqliteDatabase,
  SqliteFileChangeRepository,
  SqliteProjectRepository,
  SqliteSessionRepository,
  SqliteSyncQueueRepository,
  SqliteTaskRepository,
} from '../src/index.js';

describe('@codeflow/database', () => {
  it('runs migrations and persists projects, tasks, sessions, and segments to disk', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeflow-db-'));
    const dbPath = path.join(tmpDir, 'codeflow.sqlite');

    try {
      const db = await SqliteDatabase.open({ filePath: dbPath });
      const projectRepo = new SqliteProjectRepository(db);
      const taskRepo = new SqliteTaskRepository(db);
      const sessionRepo = new SqliteSessionRepository(db);

      await projectRepo.save({
        id: 'p1',
        name: 'CodeFlow',
        workspaceUri: 'file:///c:/CodeFlow',
        createdAt: 100,
        updatedAt: 100,
        archived: false,
      });

      await taskRepo.save({
        id: 't1',
        projectId: 'p1',
        title: 'SQLite task',
        description: 'Persist tasks',
        status: 'in_progress',
        priority: 'high',
        tags: ['db', 'sqlite'],
        totalDuration: 5000,
        createdAt: 200,
        updatedAt: 200,
      });

      await sessionRepo.saveSession({
        id: 's1',
        taskId: 't1',
        startedAt: 300,
        duration: 5000,
        status: 'active',
      });

      await sessionRepo.saveSegment({
        id: 'seg1',
        sessionId: 's1',
        startedAt: 300,
        segmentType: 'active',
      });

      await db.close();

      // Reopen from disk and verify persistence
      const reopened = await SqliteDatabase.open({ filePath: dbPath });
      const reopenedProjects = new SqliteProjectRepository(reopened);
      const reopenedTasks = new SqliteTaskRepository(reopened);
      const reopenedSessions = new SqliteSessionRepository(reopened);

      const loadedProject = await reopenedProjects.findByWorkspaceUri('file:///c:/CodeFlow');
      expect(loadedProject?.name).toBe('CodeFlow');

      const loadedTasks = await reopenedTasks.findByProjectId('p1');
      expect(loadedTasks).toHaveLength(1);
      expect(loadedTasks[0]?.tags).toEqual(['db', 'sqlite']);

      const loadedSegments = await reopenedSessions.findSegmentsBySessionId('s1');
      expect(loadedSegments).toHaveLength(1);
      expect(loadedSegments[0]?.segmentType).toBe('active');

      await reopened.close();
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('rolls back transactions on failure and supports sync_queue operations', async () => {
    const db = await SqliteDatabase.open();
    const projectRepo = new SqliteProjectRepository(db);
    const syncQueue = new SqliteSyncQueueRepository(db);

    await expect(
      db.transaction(async () => {
        await projectRepo.save({
          id: 'p-rollback',
          name: 'Temp',
          workspaceUri: 'file:///temp',
          createdAt: 1,
          updatedAt: 1,
          archived: false,
        });
        throw new Error('Simulated failure');
      }),
    ).rejects.toThrow('Simulated failure');

    expect(await projectRepo.findById('p-rollback')).toBeNull();

    await syncQueue.enqueue('task', 't1', 'upsert');
    const pending = await syncQueue.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.retryCount).toBe(0);

    await syncQueue.incrementRetry(pending[0]!.id);
    const afterRetry = await syncQueue.listPending();
    expect(afterRetry[0]?.retryCount).toBe(1);

    await syncQueue.markDone(pending[0]!.id);
    expect(await syncQueue.listPending()).toHaveLength(0);

    await db.close();
  });

  it('records task file changes and preserves A when newly added file is modified', async () => {
    const db = await SqliteDatabase.open();
    const projectRepo = new SqliteProjectRepository(db);
    const taskRepo = new SqliteTaskRepository(db);
    const fileChangeRepo = new SqliteFileChangeRepository(db);

    await projectRepo.save({
      id: 'p1',
      name: 'CodeFlow',
      workspaceUri: 'file:///c:/CodeFlow',
      createdAt: 1,
      updatedAt: 1,
      archived: false,
    });
    await taskRepo.save({
      id: 't1',
      projectId: 'p1',
      title: 'Track files',
      description: '',
      status: 'in_progress',
      priority: 'medium',
      tags: [],
      totalDuration: 0,
      createdAt: 1,
      updatedAt: 1,
    });

    await fileChangeRepo.recordChange('t1', 'apps/extension/src/newFile.ts', 'A', 100);
    await fileChangeRepo.recordChange('t1', 'apps/extension/src/newFile.ts', 'M', 200);
    await fileChangeRepo.recordChange('t1', 'package.json', 'M', 300);

    const changes = await fileChangeRepo.findByTaskId('t1');
    expect(changes).toHaveLength(2);
    expect(changes[0]?.relativePath).toBe('package.json');
    expect(changes[0]?.changeType).toBe('M');
    expect(changes[1]?.relativePath).toBe('apps/extension/src/newFile.ts');
    expect(changes[1]?.changeType).toBe('A');

    await db.close();
  });
});
