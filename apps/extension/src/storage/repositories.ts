import type { Project, Task } from '@codeflow/shared';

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
