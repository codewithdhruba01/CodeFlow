import type * as vscode from 'vscode';
import type { Project, Task } from '@codeflow/shared';
import type { IProjectRepository, ITaskRepository } from './repositories.js';

const PROJECTS_KEY = 'codeflow.projects.v1';
const TASKS_KEY = 'codeflow.tasks.v1';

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
}

/**
 * Adapter exposing separate repository views while sharing one Memento store.
 */
export function createMementoRepositories(state: vscode.Memento): {
  projectRepo: IProjectRepository;
  taskRepo: ITaskRepository;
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

  return { projectRepo, taskRepo };
}
