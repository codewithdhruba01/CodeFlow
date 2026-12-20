import type {
  ProjectStats,
  SessionSegment,
  Task,
  TaskPriority,
  TaskSortBy,
  TaskStatusFilter,
} from './types.js';

/**
 * Generates a RFC 4122 v4 UUID using Web/Node crypto.
 */
export function generateId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  // Fallback for environments without randomUUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Formats milliseconds into HH:MM:SS or compact human-readable form.
 */
export function formatDuration(ms: number): string {
  const safeMs = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Computes aggregate task statistics for a project's non-deleted tasks.
 */
export function computeProjectStats(tasks: readonly Task[]): ProjectStats {
  const activeTasks = tasks.filter((t) => t.deletedAt === undefined);
  const totalTasks = activeTasks.length;
  let todoTasks = 0;
  let inProgressTasks = 0;
  let pausedTasks = 0;
  let doneTasks = 0;
  let totalTrackedMs = 0;

  for (const task of activeTasks) {
    totalTrackedMs += task.totalDuration;
    switch (task.status) {
      case 'todo':
        todoTasks += 1;
        break;
      case 'in_progress':
        inProgressTasks += 1;
        break;
      case 'paused':
        pausedTasks += 1;
        break;
      case 'done':
        doneTasks += 1;
        break;
    }
  }

  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100);

  return {
    totalTasks,
    todoTasks,
    inProgressTasks,
    pausedTasks,
    doneTasks,
    completionPercentage,
    totalTrackedMs,
  };
}

/**
 * Validates and normalizes a task title. Throws an Error if invalid.
 */
export function validateTaskTitle(rawTitle: string): string {
  const trimmed = rawTitle.trim();
  if (trimmed.length === 0) {
    throw new Error('Task title cannot be empty.');
  }
  if (trimmed.length > 200) {
    throw new Error('Task title cannot exceed 200 characters.');
  }
  return trimmed;
}

export const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

/**
 * Filters tasks by status and optional search query.
 */
export function filterTasks(
  tasks: readonly Task[],
  statusFilter: TaskStatusFilter = 'all',
  searchQuery = '',
): Task[] {
  const query = searchQuery.trim().toLowerCase();
  return tasks.filter((task) => {
    if (task.deletedAt !== undefined) {
      return false;
    }
    if (statusFilter !== 'all' && task.status !== statusFilter) {
      return false;
    }
    if (query.length > 0) {
      const inTitle = task.title.toLowerCase().includes(query);
      const inDesc = task.description.toLowerCase().includes(query);
      const inTags = task.tags.some((tag) => tag.toLowerCase().includes(query));
      if (!inTitle && !inDesc && !inTags) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Sorts tasks by priority or creation date without mutating the input array.
 */
export function sortTasks(tasks: readonly Task[], sortBy: TaskSortBy = 'created_desc'): Task[] {
  const copy = [...tasks];
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'created_asc':
        return a.createdAt - b.createdAt;
      case 'priority_desc': {
        const diff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        return diff !== 0 ? diff : b.createdAt - a.createdAt;
      }
      case 'created_desc':
      default:
        return b.createdAt - a.createdAt;
    }
  });
  return copy;
}

/**
 * Computes active, paused, and idle durations (in ms) from recorded session segments.
 * Never relies on an in-memory interval; derives durations strictly from timestamps.
 */
export function computeSegmentDurations(
  segments: readonly SessionSegment[],
  now = Date.now(),
): { activeMs: number; pausedMs: number; idleMs: number } {
  let activeMs = 0;
  let pausedMs = 0;
  let idleMs = 0;

  for (const seg of segments) {
    const end = seg.endedAt ?? now;
    const delta = Math.max(0, end - seg.startedAt);
    switch (seg.segmentType) {
      case 'active':
        activeMs += delta;
        break;
      case 'paused':
        pausedMs += delta;
        break;
      case 'idle':
        idleMs += delta;
        break;
    }
  }

  return { activeMs, pausedMs, idleMs };
}
