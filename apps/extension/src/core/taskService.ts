import {
  computeProjectStats,
  generateId,
  validateTaskTitle,
  type CreateTaskInput,
  type ProjectStats,
  type Task,
  type TaskStatus,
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

  async updateStatus(taskId: string, status: TaskStatus): Promise<Task> {
    const task = await this.taskRepo.findById(taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    const updated: Task = {
      ...task,
      status,
      updatedAt: Date.now(),
    };
    await this.taskRepo.save(updated);
    return updated;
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
