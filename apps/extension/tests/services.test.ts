import { describe, expect, it } from 'vitest';
import type { Project, Task } from '@codeflow/shared';
import { ProjectService } from '../src/core/projectService.js';
import { TaskService } from '../src/core/taskService.js';
import type { IProjectRepository, ITaskRepository } from '../src/storage/repositories.js';

function createInMemoryRepos() {
  const projects = new Map<string, Project>();
  const tasks = new Map<string, Task>();

  const projectRepo: IProjectRepository = {
    async findAll() {
      return Array.from(projects.values());
    },
    async findById(id) {
      return projects.get(id) ?? null;
    },
    async findByWorkspaceUri(uri) {
      return Array.from(projects.values()).find((p) => p.workspaceUri === uri) ?? null;
    },
    async save(project) {
      projects.set(project.id, project);
    },
  };

  const taskRepo: ITaskRepository = {
    async findByProjectId(projectId) {
      return Array.from(tasks.values()).filter(
        (t) => t.projectId === projectId && t.deletedAt === undefined,
      );
    },
    async findById(id) {
      const task = tasks.get(id);
      return task && task.deletedAt === undefined ? task : null;
    },
    async save(task) {
      tasks.set(task.id, task);
    },
  };

  return { projectRepo, taskRepo };
}

describe('ProjectService & TaskService', () => {
  it('registers a workspace project once and reuses it', async () => {
    const { projectRepo } = createInMemoryRepos();
    const projectService = new ProjectService(projectRepo);

    const p1 = await projectService.ensureProjectForWorkspace({
      name: 'CodeFlow',
      workspaceUri: 'file:///c:/workspace/CodeFlow',
    });
    const p2 = await projectService.ensureProjectForWorkspace({
      name: 'CodeFlow',
      workspaceUri: 'file:///c:/workspace/CodeFlow',
    });

    expect(p1.id).toBe(p2.id);
    expect(await projectService.listProjects()).toHaveLength(1);
  });

  it('creates, updates status, and soft-deletes tasks', async () => {
    const { projectRepo, taskRepo } = createInMemoryRepos();
    const projectService = new ProjectService(projectRepo);
    const taskService = new TaskService(taskRepo);

    const project = await projectService.ensureProjectForWorkspace({
      name: 'CodeFlow',
      workspaceUri: 'file:///c:/workspace/CodeFlow',
    });

    const created = await taskService.createTask({
      projectId: project.id,
      title: 'Implement sidebar',
      priority: 'high',
      tags: ['mvp', 'ui'],
    });

    expect(created.status).toBe('todo');
    expect(created.tags).toEqual(['mvp', 'ui']);

    const started = await taskService.updateStatus(created.id, 'in_progress');
    expect(started.status).toBe('in_progress');

    await taskService.deleteTask(created.id);
    expect(await taskService.listTasks(project.id)).toHaveLength(0);
  });
});
