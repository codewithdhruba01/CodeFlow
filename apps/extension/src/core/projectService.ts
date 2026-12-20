import { generateId, type Project } from '@codeflow/shared';
import type { IProjectRepository } from '../storage/repositories.js';

export interface WorkspaceInfo {
  name: string;
  workspaceUri: string;
}

export class ProjectService {
  constructor(private readonly projectRepo: IProjectRepository) {}

  async ensureProjectForWorkspace(workspace: WorkspaceInfo): Promise<Project> {
    const existing = await this.projectRepo.findByWorkspaceUri(workspace.workspaceUri);
    if (existing) {
      if (existing.name !== workspace.name) {
        const updated: Project = {
          ...existing,
          name: workspace.name,
          updatedAt: Date.now(),
        };
        await this.projectRepo.save(updated);
        return updated;
      }
      return existing;
    }

    const now = Date.now();
    const created: Project = {
      id: generateId(),
      name: workspace.name,
      workspaceUri: workspace.workspaceUri,
      createdAt: now,
      updatedAt: now,
      archived: false,
    };
    await this.projectRepo.save(created);
    return created;
  }

  async listProjects(): Promise<Project[]> {
    const all = await this.projectRepo.findAll();
    return all
      .filter((p) => !p.archived)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async getProjectById(id: string): Promise<Project | null> {
    return this.projectRepo.findById(id);
  }
}
