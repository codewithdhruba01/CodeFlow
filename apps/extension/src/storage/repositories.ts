import type {
  FileChangeType,
  Project,
  SessionSegment,
  Task,
  TaskFileChange,
  WorkSession,
} from '@codeflow/shared';

export interface IProjectRepository {
  findAll(): Promise<Project[]>;
  findById(id: string): Promise<Project | null>;
  findByWorkspaceUri(workspaceUri: string): Promise<Project | null>;
  save(project: Project): Promise<void>;
}

export interface ITaskRepository {
  findByProjectId(projectId: string): Promise<Task[]>;
  findById(id: string): Promise<Task | null>;
  save(task: Task): Promise<void>;
}

export interface ISessionRepository {
  findById(id: string): Promise<WorkSession | null>;
  findByTaskId(taskId: string): Promise<WorkSession[]>;
  findOpenSessions(): Promise<WorkSession[]>;
  saveSession(session: WorkSession): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  findSegmentsBySessionId(sessionId: string): Promise<SessionSegment[]>;
  saveSegment(segment: SessionSegment): Promise<void>;
}

export interface IFileChangeRepository {
  findByTaskId(taskId: string): Promise<TaskFileChange[]>;
  recordChange(
    taskId: string,
    relativePath: string,
    changeType: FileChangeType,
    now?: number,
  ): Promise<void>;
}
