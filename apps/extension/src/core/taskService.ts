import {
  computeProjectStats,
  generateId,
  validateTaskTitle,
  type CreateTaskInput,
  type ProjectStats,
  type Task,
  type TaskStatus,
  type UpdateTaskInput,
} from '@codeflow/shared';
import type { ITaskRepository } from '../storage/repositories.js';

export class TaskService {
  constructor(private readonly taskRepo: ITaskRepository) {}

  async createTask(input: CreateTaskInput): Promise<Task> {
    const title = validateTaskTitle(input.title);
    const now = Date.now();

    const task: Task = {
      id: generateId(),
      projectId: input.projectId,
      title,
      description: input.description?.trim() ?? '',
      status: 'todo',
      priority: input.priority ?? 'medium',
      tags: (input.tags ?? []).map((t) => t.trim()).filter(Boolean),
      dueDate: input.dueDate,
      totalDuration: 0,
      createdAt: now,
      updatedAt: now,
    };

    await this.taskRepo.save(task);
    return task;
  }

  async listTasks(projectId: string): Promise<Task[]> {
    const tasks = await this.taskRepo.findByProjectId(projectId);
    return tasks.sort((a, b) => b.createdAt - a.createdAt);
  }

  async updateTask(taskId: string, updates: UpdateTaskInput): Promise<Task> {
    const task = await this.taskRepo.findById(taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    if (updates.status === 'in_progress' && task.status !== 'in_progress') {
      await this.pauseActiveTasksInProject(task.projectId, task.id);
    }

    const updated: Task = {
      ...task,
      title: updates.title !== undefined ? validateTaskTitle(updates.title) : task.title,
      description:
        updates.description !== undefined ? updates.description.trim() : task.description,
      status: updates.status ?? task.status,
      priority: updates.priority ?? task.priority,
      tags:
        updates.tags !== undefined
          ? updates.tags.map((t) => t.trim()).filter(Boolean)
          : task.tags,
      dueDate: updates.dueDate === null ? undefined : (updates.dueDate ?? task.dueDate),
      updatedAt: Date.now(),
    };

    await this.taskRepo.save(updated);
    return updated;
  }

  async updateStatus(taskId: string, status: TaskStatus): Promise<Task> {
    return this.updateTask(taskId, { status });
  }

  private async pauseActiveTasksInProject(
    projectId: string,
    excludeTaskId: string,
  ): Promise<void> {
    const projectTasks = await this.taskRepo.findByProjectId(projectId);
    const now = Date.now();
    for (const candidate of projectTasks) {
      if (candidate.id !== excludeTaskId && candidate.status === 'in_progress') {
        await this.taskRepo.save({
          ...candidate,
          status: 'paused',
          updatedAt: now,
        });
      }
    }
  }

  async deleteTask(taskId: string): Promise<void> {
    const task = await this.taskRepo.findById(taskId);
    if (!task) {
      return;
    }

    const deleted: Task = {
      ...task,
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    };
    await this.taskRepo.save(deleted);
  }

  getStats(tasks: readonly Task[]): ProjectStats {
    return computeProjectStats(tasks);
  }
}
