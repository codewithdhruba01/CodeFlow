import { describe, expect, it } from 'vitest';
import { computeProjectStats, formatDuration, generateId, validateTaskTitle } from '../src/utils.js';
import type { Task } from '../src/types.js';

describe('@codeflow/shared utils', () => {
  it('generates unique UUIDs', () => {
    const a = generateId();
    const b = generateId();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('formats durations into HH:MM:SS', () => {
    expect(formatDuration(0)).toBe('00:00:00');
    expect(formatDuration(65_000)).toBe('00:01:05');
    expect(formatDuration(3_661_000)).toBe('01:01:01');
  });

  it('validates task titles', () => {
    expect(validateTaskTitle('  Build sidebar  ')).toBe('Build sidebar');
    expect(() => validateTaskTitle('   ')).toThrow('Task title cannot be empty.');
  });

  it('computes project stats ignoring deleted tasks', () => {
    const tasks: Task[] = [
      {
        id: '1',
        projectId: 'p1',
        title: 'Task 1',
        description: '',
        status: 'done',
        priority: 'medium',
        tags: [],
        totalDuration: 60_000,
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: '2',
        projectId: 'p1',
        title: 'Task 2',
        description: '',
        status: 'todo',
        priority: 'high',
        tags: [],
        totalDuration: 0,
        createdAt: 2,
        updatedAt: 2,
      },
      {
        id: '3',
        projectId: 'p1',
        title: 'Deleted',
        description: '',
        status: 'done',
        priority: 'low',
        tags: [],
        totalDuration: 999,
        createdAt: 3,
        updatedAt: 3,
        deletedAt: 4,
      },
    ];

    const stats = computeProjectStats(tasks);
    expect(stats.totalTasks).toBe(2);
    expect(stats.doneTasks).toBe(1);
    expect(stats.todoTasks).toBe(1);
    expect(stats.completionPercentage).toBe(50);
    expect(stats.totalTrackedMs).toBe(60_000);
  });
});
