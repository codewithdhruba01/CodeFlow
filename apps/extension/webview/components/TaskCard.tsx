import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  History,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  computeSegmentDurations,
  formatDuration,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type WorkSessionWithSegments,
} from '@codeflow/shared';
import { SessionHistoryList } from './SessionHistoryList';

interface TaskCardProps {
  task: Task;
  isActive: boolean;
  activeSession: WorkSessionWithSegments | null;
  sessions: WorkSessionWithSegments[];
  onEdit: (task: Task) => void;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
  onDelete: (taskId: string) => void;
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: 'text-cf-muted border-cf-border',
  medium: 'text-cf-accent border-cf-accent/30',
  high: 'text-cf-warning border-cf-warning/30',
  urgent: 'text-cf-danger border-cf-danger/30',
};

const STATUS_BADGE: Record<TaskStatus, { label: string; style: string }> = {
  todo: { label: 'Todo', style: 'bg-cf-bg text-cf-muted border-cf-border' },
  in_progress: {
    label: 'In Progress',
    style: 'bg-cf-accent/15 text-cf-accent border-cf-accent/30',
  },
  paused: {
    label: 'Paused',
    style: 'bg-cf-warning/15 text-cf-warning border-cf-warning/30',
  },
  done: { label: 'Done', style: 'bg-cf-success/15 text-cf-success border-cf-success/30' },
};

export function TaskCard({
  task,
  isActive,
  activeSession,
  sessions,
  onEdit,
  onUpdateStatus,
  onDelete,
}: TaskCardProps) {
  const [showHistory, setShowHistory] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const isTrackingThisTask =
    isActive && activeSession?.taskId === task.id && activeSession.status === 'active';

  useEffect(() => {
    if (!isTrackingThisTask) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isTrackingThisTask]);

  const displayedDuration = (() => {
    if (!isTrackingThisTask || !activeSession) {
      return task.totalDuration;
    }
    const completedSum = sessions
      .filter((s) => s.id !== activeSession.id)
      .reduce((acc, s) => acc + s.activeDuration, 0);
    const liveActive = computeSegmentDurations(activeSession.segments, now).activeMs;
    return completedSum + liveActive;
  })();

  const isDone = task.status === 'done';
  const statusBadge = STATUS_BADGE[task.status];
  const isOverdue = Boolean(task.dueDate && !isDone && task.dueDate < Date.now());

  return (
    <div
      className={`group rounded-md border p-2.5 transition-colors ${
        isActive
          ? 'border-cf-accent/70 bg-cf-elevated'
          : 'border-cf-border bg-cf-surface hover:border-cf-border/80 hover:bg-cf-elevated/60'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {isActive && (
              <span
                className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-cf-accent"
                title="Active task"
              />
            )}
            <h3
              className={`truncate text-xs font-medium ${
                isDone ? 'text-cf-muted line-through' : 'text-cf-text'
              }`}
            >
              {task.title}
            </h3>
          </div>

          {task.description && (
            <p className="mt-1 line-clamp-2 text-[11px] text-cf-muted">{task.description}</p>
          )}
        </div>

        <span
          className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase ${
            PRIORITY_STYLES[task.priority]
          }`}
        >
          {task.priority}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span
          className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${statusBadge.style}`}
        >
          {statusBadge.label}
        </span>

        {task.dueDate && (
          <span
            className={`flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] ${
              isOverdue
                ? 'border-cf-danger/40 bg-cf-danger/10 text-cf-danger'
                : 'border-cf-border bg-cf-bg text-cf-muted'
            }`}
          >
            <Calendar className="h-2.5 w-2.5" />
            <span>{new Date(task.dueDate).toLocaleDateString()}</span>
          </span>
        )}

        {task.tags.map((tag) => (
          <span key={tag} className="rounded bg-cf-bg px-1.5 py-0.5 text-[10px] text-cf-muted">
            #{tag}
          </span>
        ))}
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-cf-border/60 pt-2">
        <div
          className={`flex items-center gap-1 font-mono text-[11px] ${
            isTrackingThisTask ? 'font-semibold text-cf-accent' : 'text-cf-muted'
          }`}
        >
          <Clock className="h-3 w-3" />
          <span>{formatDuration(displayedDuration)}</span>
        </div>

        <div className="flex items-center gap-1">
          {!isDone && task.status !== 'in_progress' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(task.id, 'in_progress')}
              title={task.status === 'paused' ? 'Resume working' : 'Start working'}
              className="flex items-center gap-1 rounded bg-cf-accent/15 px-2 py-0.5 text-[11px] font-medium text-cf-accent hover:bg-cf-accent/25"
            >
              <Play className="h-3 w-3" />
              <span>{task.status === 'paused' ? 'Resume' : 'Start'}</span>
            </button>
          )}

          {task.status === 'in_progress' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(task.id, 'paused')}
              title="Pause task"
              className="flex items-center gap-1 rounded bg-cf-warning/15 px-2 py-0.5 text-[11px] font-medium text-cf-warning hover:bg-cf-warning/25"
            >
              <Pause className="h-3 w-3" />
              <span>Pause</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            title="Session history"
            className={`flex items-center gap-0.5 rounded p-1 text-[10px] ${
              showHistory
                ? 'bg-cf-accent/15 text-cf-accent'
                : 'text-cf-muted hover:bg-cf-elevated hover:text-cf-text'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            {sessions.length > 0 && <span className="font-mono">{sessions.length}</span>}
          </button>

          <button
            type="button"
            onClick={() => onEdit(task)}
            title="Edit task"
            className="rounded p-1 text-cf-muted hover:bg-cf-elevated hover:text-cf-text"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          {!isDone ? (
            <button
              type="button"
              onClick={() => onUpdateStatus(task.id, 'done')}
              title="Mark as done"
              className="rounded p-1 text-cf-muted hover:bg-cf-success/15 hover:text-cf-success"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onUpdateStatus(task.id, 'todo')}
              title="Reopen task"
              className="rounded p-1 text-cf-muted hover:bg-cf-elevated hover:text-cf-text"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onDelete(task.id)}
            title="Delete task"
            className="rounded p-1 text-cf-muted hover:bg-cf-danger/15 hover:text-cf-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {showHistory && <SessionHistoryList sessions={sessions} />}
    </div>
  );
}
