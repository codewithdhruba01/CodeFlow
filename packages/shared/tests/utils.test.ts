import { describe, expect, it } from 'vitest';
import {
  computeProjectStats,
  computeSegmentDurations,
  filterTasks,
  formatDuration,
  generateId,
  sortTasks,
  validateTaskTitle,
} from '../src/utils.js';
import type { SessionSegment, Task } from '../src/types.js';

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

  it('filters and sorts tasks by status, search query, and priority', () => {
    const tasks: Task[] = [
      {
        id: '1',
        projectId: 'p1',
        title: 'Low task',
        description: 'Minor cleanup',
        status: 'todo',
        priority: 'low',
        tags: ['chore'],
        totalDuration: 0,
        createdAt: 100,
        updatedAt: 100,
      },
      {
        id: '2',
        projectId: 'p1',
        title: 'Urgent bugfix',
        description: 'Fix login crash',
        status: 'in_progress',
        priority: 'urgent',
        tags: ['auth'],
        totalDuration: 0,
        createdAt: 200,
        updatedAt: 200,
      },
    ];

    expect(filterTasks(tasks, 'in_progress')).toHaveLength(1);
    expect(filterTasks(tasks, 'all', 'auth').map((t) => t.id)).toEqual(['2']);
    expect(sortTasks(tasks, 'priority_desc').map((t) => t.id)).toEqual(['2', '1']);
    expect(sortTasks(tasks, 'created_asc').map((t) => t.id)).toEqual(['1', '2']);
  });

  it('computes active, paused, and idle durations from segments', () => {
    const segments: SessionSegment[] = [
      { id: 's1', sessionId: 'sess1', startedAt: 1000, endedAt: 6000, segmentType: 'active' },
      { id: 's2', sessionId: 'sess1', startedAt: 6000, endedAt: 9000, segmentType: 'idle' },
      { id: 's3', sessionId: 'sess1', startedAt: 9000, endedAt: 11000, segmentType: 'paused' },
      { id: 's4', sessionId: 'sess1', startedAt: 11000, segmentType: 'active' },
    ];

    const result = computeSegmentDurations(segments, 15000);
    expect(result.activeMs).toBe(9000);
    expect(result.idleMs).toBe(3000);
    expect(result.pausedMs).toBe(2000);
  });
});
