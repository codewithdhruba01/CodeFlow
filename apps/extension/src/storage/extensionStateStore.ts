import type * as vscode from 'vscode';
import type { Project, SessionSegment, Task, WorkSession } from '@codeflow/shared';
import type {
  IProjectRepository,
  ISessionRepository,
  ITaskRepository,
} from './repositories.js';

const PROJECTS_KEY = 'codeflow.projects.v1';
const TASKS_KEY = 'codeflow.tasks.v1';
const SESSIONS_KEY = 'codeflow.sessions.v1';
const SEGMENTS_KEY = 'codeflow.segments.v1';

/**
 * Phase 1 persistent storage backed by VS Code globalState.
 * Replaced by SQLite in Phase 4 without changing core services.
 */
export class ExtensionStateStore {
  constructor(private readonly state: vscode.Memento) {}

  async findAllProjects(): Promise<Project[]> {
    return this.state.get<Project[]>(PROJECTS_KEY, []);
  }

  async findProjectById(id: string): Promise<Project | null> {
    const projects = await this.findAllProjects();
    return projects.find((p) => p.id === id) ?? null;
  }

  async findProjectByWorkspaceUri(workspaceUri: string): Promise<Project | null> {
    const projects = await this.findAllProjects();
    return projects.find((p) => p.workspaceUri === workspaceUri) ?? null;
  }

  async save(entity: Project | Task): Promise<void> {
    if ('workspaceUri' in entity) {
      const projects = await this.findAllProjects();
      const idx = projects.findIndex((p) => p.id === entity.id);
      const next = [...projects];
      if (idx >= 0) {
        next[idx] = entity;
      } else {
        next.push(entity);
      }
      await this.state.update(PROJECTS_KEY, next);
      return;
    }

    const tasks = this.state.get<Task[]>(TASKS_KEY, []);
    const idx = tasks.findIndex((t) => t.id === entity.id);
    const next = [...tasks];
    if (idx >= 0) {
      next[idx] = entity;
    } else {
      next.push(entity);
    }
    await this.state.update(TASKS_KEY, next);
  }

  async findTasksByProjectId(projectId: string): Promise<Task[]> {
    const tasks = this.state.get<Task[]>(TASKS_KEY, []);
    return tasks.filter((t) => t.projectId === projectId && t.deletedAt === undefined);
  }

  async findTaskById(id: string): Promise<Task | null> {
    const tasks = this.state.get<Task[]>(TASKS_KEY, []);
    return tasks.find((t) => t.id === id && t.deletedAt === undefined) ?? null;
  }

  async findSessionById(id: string): Promise<WorkSession | null> {
    const sessions = this.state.get<WorkSession[]>(SESSIONS_KEY, []);
    return sessions.find((s) => s.id === id) ?? null;
  }

  async findSessionsByTaskId(taskId: string): Promise<WorkSession[]> {
    const sessions = this.state.get<WorkSession[]>(SESSIONS_KEY, []);
    return sessions.filter((s) => s.taskId === taskId);
  }

  async findOpenSessions(): Promise<WorkSession[]> {
    const sessions = this.state.get<WorkSession[]>(SESSIONS_KEY, []);
    return sessions.filter((s) => s.status !== 'completed');
  }

  async saveSession(session: WorkSession): Promise<void> {
    const sessions = this.state.get<WorkSession[]>(SESSIONS_KEY, []);
    const idx = sessions.findIndex((s) => s.id === session.id);
    const next = [...sessions];
    if (idx >= 0) {
      next[idx] = session;
    } else {
      next.push(session);
    }
    await this.state.update(SESSIONS_KEY, next);
  }

  async deleteSession(sessionId: string): Promise<void> {
    const sessions = this.state.get<WorkSession[]>(SESSIONS_KEY, []);
    await this.state.update(
      SESSIONS_KEY,
      sessions.filter((s) => s.id !== sessionId),
    );
    const segments = this.state.get<SessionSegment[]>(SEGMENTS_KEY, []);
    await this.state.update(
      SEGMENTS_KEY,
      segments.filter((seg) => seg.sessionId !== sessionId),
    );
  }

  async findSegmentsBySessionId(sessionId: string): Promise<SessionSegment[]> {
    const segments = this.state.get<SessionSegment[]>(SEGMENTS_KEY, []);
    return segments
      .filter((seg) => seg.sessionId === sessionId)
      .sort((a, b) => a.startedAt - b.startedAt);
  }

  async saveSegment(segment: SessionSegment): Promise<void> {
    const segments = this.state.get<SessionSegment[]>(SEGMENTS_KEY, []);
    const idx = segments.findIndex((s) => s.id === segment.id);
    const next = [...segments];
    if (idx >= 0) {
      next[idx] = segment;
    } else {
      next.push(segment);
    }
    await this.state.update(SEGMENTS_KEY, next);
  }
}

/**
 * Adapter exposing separate repository views while sharing one Memento store.
 */
export function createMementoRepositories(state: vscode.Memento): {
  projectRepo: IProjectRepository;
  taskRepo: ITaskRepository;
  sessionRepo: ISessionRepository;
} {
  const store = new ExtensionStateStore(state);

  const projectRepo: IProjectRepository = {
    findAll: () => store.findAllProjects(),
    findById: (id) => store.findProjectById(id),
    findByWorkspaceUri: (uri) => store.findProjectByWorkspaceUri(uri),
    save: (project) => store.save(project),
  };

  const taskRepo: ITaskRepository = {
    findByProjectId: (projectId) => store.findTasksByProjectId(projectId),
    findById: (id) => store.findTaskById(id),
    save: (task) => store.save(task),
  };

  const sessionRepo: ISessionRepository = {
    findById: (id) => store.findSessionById(id),
    findByTaskId: (taskId) => store.findSessionsByTaskId(taskId),
    findOpenSessions: () => store.findOpenSessions(),
    saveSession: (session) => store.saveSession(session),
    deleteSession: (sessionId) => store.deleteSession(sessionId),
    findSegmentsBySessionId: (sessionId) => store.findSegmentsBySessionId(sessionId),
    saveSegment: (segment) => store.saveSegment(segment),
  };

  return { projectRepo, taskRepo, sessionRepo };
}
