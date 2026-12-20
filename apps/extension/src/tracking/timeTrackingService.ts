import {
  computeSegmentDurations,
  generateId,
  type InterruptedSessionInfo,
  type SegmentType,
  type SessionSegment,
  type WorkSession,
  type WorkSessionWithSegments,
} from '@codeflow/shared';
import type { ISessionRepository, ITaskRepository } from '../storage/repositories.js';

export class TimeTrackingService {
  constructor(
    private readonly sessionRepo: ISessionRepository,
    private readonly taskRepo: ITaskRepository,
  ) {}

  async startTask(taskId: string, now = Date.now()): Promise<WorkSessionWithSegments> {
    const task = await this.taskRepo.findById(taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    // Enforce single active session per local profile: close other open sessions
    const openSessions = await this.sessionRepo.findOpenSessions();
    let existingForTask: WorkSession | null = null;

    for (const open of openSessions) {
      if (open.taskId === taskId) {
        existingForTask = open;
      } else {
        await this.completeSessionInternal(open, now);
      }
    }

    if (existingForTask) {
      if (existingForTask.status === 'active') {
        return this.enrichSession(existingForTask, now);
      }
      return this.resumeSession(existingForTask.id, now);
    }

    const sessionId = generateId();
    const session: WorkSession = {
      id: sessionId,
      taskId,
      startedAt: now,
      duration: 0,
      status: 'active',
    };

    const initialSegment: SessionSegment = {
      id: generateId(),
      sessionId,
      startedAt: now,
      segmentType: 'active',
    };

    await this.sessionRepo.saveSession(session);
    await this.sessionRepo.saveSegment(initialSegment);
    await this.updateTaskStatusAndDuration(taskId, 'in_progress', now);

    return this.enrichSession(session, now);
  }

  async pauseTask(
    taskId: string,
    reason: Extract<SegmentType, 'paused' | 'idle'> = 'paused',
    atTime = Date.now(),
  ): Promise<WorkSessionWithSegments | null> {
    const openSessions = await this.sessionRepo.findOpenSessions();
    const active = openSessions.find((s) => s.taskId === taskId && s.status === 'active');
    if (!active) {
      return null;
    }

    await this.closeOpenSegments(active.id, atTime);
    await this.sessionRepo.saveSegment({
      id: generateId(),
      sessionId: active.id,
      startedAt: atTime,
      segmentType: reason,
    });

    const segments = await this.sessionRepo.findSegmentsBySessionId(active.id);
    const { activeMs } = computeSegmentDurations(segments, atTime);

    const updatedSession: WorkSession = {
      ...active,
      duration: activeMs,
      status: 'paused',
    };
    await this.sessionRepo.saveSession(updatedSession);
    await this.updateTaskStatusAndDuration(taskId, 'paused', atTime);

    return this.enrichSession(updatedSession, atTime);
  }

  async resumeTask(taskId: string, now = Date.now()): Promise<WorkSessionWithSegments> {
    const openSessions = await this.sessionRepo.findOpenSessions();
    const existing = openSessions.find((s) => s.taskId === taskId);
    if (!existing) {
      return this.startTask(taskId, now);
    }

    // Complete any other open sessions first
    for (const open of openSessions) {
      if (open.id !== existing.id) {
        await this.completeSessionInternal(open, now);
      }
    }

    return this.resumeSession(existing.id, now);
  }

  async resumeSession(sessionId: string, now = Date.now()): Promise<WorkSessionWithSegments> {
    const session = await this.sessionRepo.findById(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    if (session.status === 'active') {
      return this.enrichSession(session, now);
    }

    await this.closeOpenSegments(session.id, now);
    await this.sessionRepo.saveSegment({
      id: generateId(),
      sessionId: session.id,
      startedAt: now,
      segmentType: 'active',
    });

    const updated: WorkSession = {
      ...session,
      endedAt: undefined,
      status: 'active',
    };
    await this.sessionRepo.saveSession(updated);
    await this.updateTaskStatusAndDuration(session.taskId, 'in_progress', now);

    return this.enrichSession(updated, now);
  }

  async completeTask(taskId: string, now = Date.now()): Promise<void> {
    const openSessions = await this.sessionRepo.findOpenSessions();
    for (const open of openSessions) {
      if (open.taskId === taskId) {
        await this.completeSessionInternal(open, now);
      }
    }
    await this.updateTaskStatusAndDuration(taskId, 'done', now);
  }

  async reopenTask(taskId: string, now = Date.now()): Promise<void> {
    const task = await this.taskRepo.findById(taskId);
    if (!task) {
      return;
    }
    await this.taskRepo.save({
      ...task,
      status: 'todo',
      updatedAt: now,
    });
  }

  /**
   * Detects sessions left in 'active' state after an editor restart/reload,
   * freezes their open segment at `lastRecordedAt`, and marks them 'interrupted'.
   */
  async recoverInterruptedSessionsOnStartup(
    lastRecordedAt?: number,
    now = Date.now(),
  ): Promise<InterruptedSessionInfo | null> {
    const openSessions = await this.sessionRepo.findOpenSessions();
    let firstInterrupted: InterruptedSessionInfo | null = null;

    for (const session of openSessions) {
      if (session.status === 'active') {
        const segments = await this.sessionRepo.findSegmentsBySessionId(session.id);
        const lastSeg = segments[segments.length - 1];
        const freezeAt = Math.max(
          lastSeg?.startedAt ?? session.startedAt,
          lastRecordedAt ?? lastSeg?.startedAt ?? session.startedAt,
        );

        await this.closeOpenSegments(session.id, freezeAt);
        const updatedSegments = await this.sessionRepo.findSegmentsBySessionId(session.id);
        const { activeMs } = computeSegmentDurations(updatedSegments, freezeAt);

        const interrupted: WorkSession = {
          ...session,
          duration: activeMs,
          status: 'interrupted',
        };
        await this.sessionRepo.saveSession(interrupted);

        const task = await this.taskRepo.findById(session.taskId);
        if (task) {
          await this.updateTaskStatusAndDuration(task.id, 'paused', now);
          if (!firstInterrupted) {
            firstInterrupted = {
              session: await this.enrichSession(interrupted, freezeAt),
              task,
            };
          }
        }
      } else if (session.status === 'interrupted' && !firstInterrupted) {
        const task = await this.taskRepo.findById(session.taskId);
        if (task) {
          firstInterrupted = {
            session: await this.enrichSession(session, now),
            task,
          };
        }
      }
    }

    return firstInterrupted;
  }

  async discardInterruptedSession(sessionId: string, now = Date.now()): Promise<void> {
    const session = await this.sessionRepo.findById(sessionId);
    if (!session) {
      return;
    }

    await this.sessionRepo.deleteSession(sessionId);
    const totalMs = await this.computeTaskTotalDuration(session.taskId, now);
    const task = await this.taskRepo.findById(session.taskId);
    if (task) {
      await this.taskRepo.save({
        ...task,
        status: task.status === 'in_progress' || task.status === 'paused' ? 'todo' : task.status,
        totalDuration: totalMs,
        updatedAt: now,
      });
    }
  }

  async getActiveSession(now = Date.now()): Promise<WorkSessionWithSegments | null> {
    const openSessions = await this.sessionRepo.findOpenSessions();
    const active = openSessions.find((s) => s.status === 'active');
    return active ? this.enrichSession(active, now) : null;
  }

  async getInterruptedSession(now = Date.now()): Promise<InterruptedSessionInfo | null> {
    const openSessions = await this.sessionRepo.findOpenSessions();
    const interrupted = openSessions.find((s) => s.status === 'interrupted');
    if (!interrupted) {
      return null;
    }
    const task = await this.taskRepo.findById(interrupted.taskId);
    if (!task) {
      return null;
    }
    return {
      session: await this.enrichSession(interrupted, now),
      task,
    };
  }

  async getSessionsForTask(taskId: string, now = Date.now()): Promise<WorkSessionWithSegments[]> {
    const sessions = await this.sessionRepo.findByTaskId(taskId);
    const enriched = await Promise.all(sessions.map((s) => this.enrichSession(s, now)));
    return enriched.sort((a, b) => b.startedAt - a.startedAt);
  }

  private async completeSessionInternal(session: WorkSession, now: number): Promise<void> {
    await this.closeOpenSegments(session.id, now);
    const segments = await this.sessionRepo.findSegmentsBySessionId(session.id);
    const { activeMs } = computeSegmentDurations(segments, now);

    const completed: WorkSession = {
      ...session,
      endedAt: now,
      duration: activeMs,
      status: 'completed',
    };
    await this.sessionRepo.saveSession(completed);

    const task = await this.taskRepo.findById(session.taskId);
    if (task) {
      const totalMs = await this.computeTaskTotalDuration(task.id, now);
      await this.taskRepo.save({
        ...task,
        status: task.status === 'in_progress' ? 'paused' : task.status,
        totalDuration: totalMs,
        updatedAt: now,
      });
    }
  }

  private async closeOpenSegments(sessionId: string, endedAt: number): Promise<void> {
    const segments = await this.sessionRepo.findSegmentsBySessionId(sessionId);
    for (const seg of segments) {
      if (seg.endedAt === undefined) {
        await this.sessionRepo.saveSegment({
          ...seg,
          endedAt: Math.max(seg.startedAt, endedAt),
        });
      }
    }
  }

  private async updateTaskStatusAndDuration(
    taskId: string,
    status: 'todo' | 'in_progress' | 'paused' | 'done',
    now: number,
  ): Promise<void> {
    const task = await this.taskRepo.findById(taskId);
    if (!task) {
      return;
    }
    const totalDuration = await this.computeTaskTotalDuration(taskId, now);
    await this.taskRepo.save({
      ...task,
      status,
      totalDuration,
      updatedAt: now,
    });
  }

  private async computeTaskTotalDuration(taskId: string, now: number): Promise<number> {
    const sessions = await this.sessionRepo.findByTaskId(taskId);
    let total = 0;
    for (const s of sessions) {
      if (s.status === 'completed') {
        total += s.duration;
      } else {
        const segments = await this.sessionRepo.findSegmentsBySessionId(s.id);
        total += computeSegmentDurations(segments, now).activeMs;
      }
    }
    return total;
  }

  private async enrichSession(
    session: WorkSession,
    now: number,
  ): Promise<WorkSessionWithSegments> {
    const segments = await this.sessionRepo.findSegmentsBySessionId(session.id);
    const { activeMs, pausedMs, idleMs } = computeSegmentDurations(segments, now);
    return {
      ...session,
      duration: activeMs,
      segments,
      activeDuration: activeMs,
      pausedDuration: pausedMs,
      idleDuration: idleMs,
    };
  }
}
