import { describe, expect, it } from 'vitest';
import type { Project, SessionSegment, Task, WorkSession } from '@codeflow/shared';
import { ProjectService } from '../src/core/projectService.js';
import { TaskService } from '../src/core/taskService.js';
import type {
  IProjectRepository,
  ISessionRepository,
  ITaskRepository,
} from '../src/storage/repositories.js';
import { TimeTrackingService } from '../src/tracking/timeTrackingService.js';

function createRepos() {
  const projects = new Map<string, Project>();
  const tasks = new Map<string, Task>();
  const sessions = new Map<string, WorkSession>();
  const segments = new Map<string, SessionSegment>();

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

  const sessionRepo: ISessionRepository = {
    async findById(id) {
      return sessions.get(id) ?? null;
    },
    async findByTaskId(taskId) {
      return Array.from(sessions.values()).filter((s) => s.taskId === taskId);
    },
    async findOpenSessions() {
      return Array.from(sessions.values()).filter((s) => s.status !== 'completed');
    },
    async saveSession(session) {
      sessions.set(session.id, session);
    },
    async deleteSession(sessionId) {
      sessions.delete(sessionId);
      for (const [segId, seg] of segments.entries()) {
        if (seg.sessionId === sessionId) {
          segments.delete(segId);
        }
      }
    },
    async findSegmentsBySessionId(sessionId) {
      return Array.from(segments.values())
        .filter((s) => s.sessionId === sessionId)
        .sort((a, b) => a.startedAt - b.startedAt);
    },
    async saveSegment(segment) {
      segments.set(segment.id, segment);
    },
  };

  return { projectRepo, taskRepo, sessionRepo };
}

describe('TimeTrackingService', () => {
  it('tracks active, idle/paused segments and excludes paused time from active duration', async () => {
    const { projectRepo, taskRepo, sessionRepo } = createRepos();
    const projectService = new ProjectService(projectRepo);
    const taskService = new TaskService(taskRepo);
    const tracker = new TimeTrackingService(sessionRepo, taskRepo);

    const project = await projectService.ensureProjectForWorkspace({
      name: 'CodeFlow',
      workspaceUri: 'file:///c:/workspace/CodeFlow',
    });
    const task = await taskService.createTask({ projectId: project.id, title: 'Implement timer' });

    const s1 = await tracker.startTask(task.id, 10_000);
    // Duplicate start returns same session
    const s1Again = await tracker.startTask(task.id, 12_000);
    expect(s1Again.id).toBe(s1.id);

    // Pause due to idle at 40_000 (30s active)
    await tracker.pauseTask(task.id, 'idle', 40_000);
    // Resume at 100_000 (60s idle ignored)
    await tracker.resumeTask(task.id, 100_000);
    // Complete at 120_000 (20s active)
    await tracker.completeTask(task.id, 120_000);

    const updatedTask = await taskRepo.findById(task.id);
    expect(updatedTask?.status).toBe('done');
    expect(updatedTask?.totalDuration).toBe(50_000);

    const history = await tracker.getSessionsForTask(task.id, 120_000);
    expect(history).toHaveLength(1);
    expect(history[0]?.activeDuration).toBe(50_000);
    expect(history[0]?.idleDuration).toBe(60_000);
  });

  it('enforces single active session when switching tasks', async () => {
    const { projectRepo, taskRepo, sessionRepo } = createRepos();
    const projectService = new ProjectService(projectRepo);
    const taskService = new TaskService(taskRepo);
    const tracker = new TimeTrackingService(sessionRepo, taskRepo);

    const project = await projectService.ensureProjectForWorkspace({
      name: 'CodeFlow',
      workspaceUri: 'file:///c:/workspace/CodeFlow',
    });
    const t1 = await taskService.createTask({ projectId: project.id, title: 'Task 1' });
    const t2 = await taskService.createTask({ projectId: project.id, title: 'Task 2' });

    await tracker.startTask(t1.id, 1_000);
    await tracker.startTask(t2.id, 11_000);

    const active = await tracker.getActiveSession(15_000);
    expect(active?.taskId).toBe(t2.id);

    const t1After = await taskRepo.findById(t1.id);
    expect(t1After?.status).toBe('paused');
    expect(t1After?.totalDuration).toBe(10_000);
  });

  it('recovers interrupted sessions on startup and supports resume or discard', async () => {
    const { projectRepo, taskRepo, sessionRepo } = createRepos();
    const projectService = new ProjectService(projectRepo);
    const taskService = new TaskService(taskRepo);
    const tracker = new TimeTrackingService(sessionRepo, taskRepo);

    const project = await projectService.ensureProjectForWorkspace({
      name: 'CodeFlow',
      workspaceUri: 'file:///c:/workspace/CodeFlow',
    });
    const t1 = await taskService.createTask({ projectId: project.id, title: 'Crash recovery' });

    await tracker.startTask(t1.id, 1_000);
    // Simulate reload at 50_000 with last heartbeat at 21_000
    const interrupted = await tracker.recoverInterruptedSessionsOnStartup(21_000, 50_000);
    expect(interrupted?.task.id).toBe(t1.id);
    expect(interrupted?.session.activeDuration).toBe(20_000);

    // Discard interrupted session
    await tracker.discardInterruptedSession(interrupted!.session.id, 55_000);
    expect(await tracker.getInterruptedSession(55_000)).toBeNull();
    const afterDiscard = await taskRepo.findById(t1.id);
    expect(afterDiscard?.status).toBe('todo');
    expect(afterDiscard?.totalDuration).toBe(0);
  });
});
