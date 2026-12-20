import * as path from 'node:path';
import * as vscode from 'vscode';
import {
  SqliteDatabase,
  SqliteFileChangeRepository,
  SqliteProjectRepository,
  SqliteSessionRepository,
  SqliteSyncQueueRepository,
  SqliteTaskRepository,
} from '@codeflow/database';
import type { Project, SessionSegment, Task, WorkSession } from '@codeflow/shared';
import type { Logger } from '../utils/logger.js';
import type {
  IFileChangeRepository,
  IProjectRepository,
  ISessionRepository,
  ITaskRepository,
} from './repositories.js';

const MIGRATED_KEY = 'codeflow.sqliteMigrated.v1';

async function migrateLegacyMementoIfNeeded(
  state: vscode.Memento,
  db: SqliteDatabase,
  projectRepo: SqliteProjectRepository,
  taskRepo: SqliteTaskRepository,
  sessionRepo: SqliteSessionRepository,
  logger: Logger,
): Promise<void> {
  if (state.get<boolean>(MIGRATED_KEY, false)) {
    return;
  }

  const existingProjects = await projectRepo.findAll();
  if (existingProjects.length > 0) {
    await state.update(MIGRATED_KEY, true);
    return;
  }

  const legacyProjects = state.get<Project[]>('codeflow.projects.v1', []);
  const legacyTasks = state.get<Task[]>('codeflow.tasks.v1', []);
  const legacySessions = state.get<WorkSession[]>('codeflow.sessions.v1', []);
  const legacySegments = state.get<SessionSegment[]>('codeflow.segments.v1', []);

  if (
    legacyProjects.length === 0 &&
    legacyTasks.length === 0 &&
    legacySessions.length === 0 &&
    legacySegments.length === 0
  ) {
    await state.update(MIGRATED_KEY, true);
    return;
  }

  logger.info(
    `Migrating ${legacyProjects.length} projects, ${legacyTasks.length} tasks, ${legacySessions.length} sessions from Memento to SQLite...`,
  );

  await db.transaction(async () => {
    for (const project of legacyProjects) {
      await projectRepo.save(project);
    }
    for (const task of legacyTasks) {
      await taskRepo.save(task);
    }
    for (const session of legacySessions) {
      await sessionRepo.saveSession(session);
    }
    for (const segment of legacySegments) {
      await sessionRepo.saveSegment(segment);
    }
  });

  await state.update(MIGRATED_KEY, true);
  logger.info('Legacy Memento-to-SQLite migration complete.');
}

export async function createSqliteRepositories(
  context: vscode.ExtensionContext,
  logger: Logger,
): Promise<{
  db: SqliteDatabase;
  projectRepo: IProjectRepository;
  taskRepo: ITaskRepository;
  sessionRepo: ISessionRepository;
  fileChangeRepo: IFileChangeRepository;
  syncQueueRepo: SqliteSyncQueueRepository;
}> {
  const dbPath = path.join(context.globalStorageUri.fsPath, 'codeflow.sqlite');
  const wasmPath = vscode.Uri.joinPath(context.extensionUri, 'dist', 'sql-wasm.wasm').fsPath;

  const db = await SqliteDatabase.open({ filePath: dbPath, wasmPath });
  const projectRepo = new SqliteProjectRepository(db);
  const taskRepo = new SqliteTaskRepository(db);
  const sessionRepo = new SqliteSessionRepository(db);
  const fileChangeRepo = new SqliteFileChangeRepository(db);
  const syncQueueRepo = new SqliteSyncQueueRepository(db);

  await migrateLegacyMementoIfNeeded(
    context.globalState,
    db,
    projectRepo,
    taskRepo,
    sessionRepo,
    logger,
  );

  return { db, projectRepo, taskRepo, sessionRepo, fileChangeRepo, syncQueueRepo };
}
