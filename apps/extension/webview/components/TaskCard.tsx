import { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  FileDiff,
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
  type TaskFileChange,
  type TaskPriority,
  type TaskStatus,
  type WorkSessionWithSegments,
} from '@codeflow/shared';
import { SessionHistoryList } from './SessionHistoryList';
import { TaskFileChangesList } from './TaskFileChangesList';

interface TaskCardProps {
  task: Task;
  isActive: boolean;
  activeSession: WorkSessionWithSegments | null;
  sessions: WorkSessionWithSegments[];
  fileChanges: TaskFileChange[];
  onEdit: (task: Task) => void;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
  onDelete: (taskId: string) => void;
  onOpenFile: (relativePath: string) => void;
}

const PRIORITY_DOT: Record<TaskPriority, { color: string; label: string }> = {
  low: { color: 'bg-cf-muted/60', label: 'Low priority' },
  medium: { color: 'bg-cf-accent', label: 'Medium priority' },
  high: { color: 'bg-cf-warning', label: 'High priority' },
  urgent: { color: 'bg-cf-danger', label: 'Urgent priority' },
};

const STATUS_LABEL: Record<TaskStatus, { text: string; color: string }> = {
  todo: { text: 'Todo', color: 'text-cf-muted' },
  in_progress: { text: 'Tracking', color: 'text-cf-accent' },
  paused: { text: 'Paused', color: 'text-cf-warning' },
  done: { text: 'Done', color: 'text-cf-success' },
};

export function TaskCard({
  task,
  isActive,
  activeSession,
  sessions,
  fileChanges,
  onEdit,
  onUpdateStatus,
  onDelete,
  onOpenFile,
}: TaskCardProps) {
  const [showHistory, setShowHistory] = useState(false);
  const [showFiles, setShowFiles] = useState(false);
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
  const priority = PRIORITY_DOT[task.priority];
  const statusInfo = STATUS_LABEL[task.status];
  const isOverdue = Boolean(task.dueDate && !isDone && task.dueDate < Date.now());

  return (
    <div
      className={`group rounded-xl border p-3 transition-all ${
        isActive
          ? 'border-cf-accent/40 bg-cf-elevated/90 shadow-sm ring-1 ring-cf-accent/15'
          : 'border-cf-border/80 bg-cf-surface/60 hover:border-cf-border hover:bg-cf-surface'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${priority.color}`}
              title={priority.label}
            />
            <h3
              className={`truncate text-[12.5px] font-medium leading-snug ${
                isDone ? 'text-cf-muted line-through' : 'text-cf-text'
              }`}
            >
              {task.title}
            </h3>
          </div>

          {task.description && (
            <p className="mt-1 line-clamp-2 pl-4 text-[11px] leading-relaxed text-cf-muted">
              {task.description}
            </p>
          )}
        </div>

        <span className={`shrink-0 text-[10px] font-medium ${statusInfo.color}`}>
          {statusInfo.text}
        </span>
      </div>

      {(task.dueDate || task.tags.length > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-4">
          {task.dueDate && (
            <span
              className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] ${
                isOverdue
                  ? 'bg-cf-danger/10 text-cf-danger'
                  : 'bg-cf-bg/80 text-cf-muted'
              }`}
            >
              <Calendar className="h-2.5 w-2.5" />
              <span>{new Date(task.dueDate).toLocaleDateString()}</span>
            </span>
          )}

          {task.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-cf-bg/80 px-1.5 py-0.5 text-[10px] text-cf-muted"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between pt-1">
        <div
          className={`flex items-center gap-1.5 font-mono text-[11px] tabular-nums ${
            isTrackingThisTask ? 'font-medium text-cf-accent' : 'text-cf-muted'
          }`}
        >
          <Clock className="h-3 w-3" />
          <span>{formatDuration(displayedDuration)}</span>
        </div>

        <div className="flex items-center gap-1">
          <div className="flex items-center gap-0.5 opacity-80 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => setShowFiles((prev) => !prev)}
              title="Changed files"
              className={`flex items-center gap-0.5 rounded-md p-1 text-[10px] transition-colors ${
                showFiles
                  ? 'bg-cf-accent/15 text-cf-accent'
                  : 'text-cf-muted hover:bg-cf-elevated hover:text-cf-text'
              }`}
            >
              <FileDiff className="h-3.5 w-3.5" />
              {fileChanges.length > 0 && (
                <span className="font-mono tabular-nums">{fileChanges.length}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              title="Session history"
              className={`flex items-center gap-0.5 rounded-md p-1 text-[10px] transition-colors ${
                showHistory
                  ? 'bg-cf-accent/15 text-cf-accent'
                  : 'text-cf-muted hover:bg-cf-elevated hover:text-cf-text'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              {sessions.length > 0 && (
                <span className="font-mono tabular-nums">{sessions.length}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onEdit(task)}
              title="Edit task"
              className="rounded-md p-1 text-cf-muted transition-colors hover:bg-cf-elevated hover:text-cf-text"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onDelete(task.id)}
              title="Delete task"
              className="rounded-md p-1 text-cf-muted transition-colors hover:bg-cf-danger/15 hover:text-cf-danger"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {!isDone ? (
            <button
              type="button"
              onClick={() => onUpdateStatus(task.id, 'done')}
              title="Mark as done"
              className="rounded-md p-1 text-cf-muted transition-colors hover:bg-cf-success/15 hover:text-cf-success"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onUpdateStatus(task.id, 'todo')}
              title="Reopen task"
              className="rounded-md p-1 text-cf-muted transition-colors hover:bg-cf-elevated hover:text-cf-text"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}

          {!isDone && task.status !== 'in_progress' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(task.id, 'in_progress')}
              title={task.status === 'paused' ? 'Resume working' : 'Start working'}
              className="ml-0.5 flex items-center gap-1 rounded-md bg-cf-accent/15 px-2 py-0.5 text-[11px] font-medium text-cf-accent transition-colors hover:bg-cf-accent/25"
            >
              <Play className="h-2.5 w-2.5 fill-current" />
              <span>{task.status === 'paused' ? 'Resume' : 'Start'}</span>
            </button>
          )}

          {task.status === 'in_progress' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(task.id, 'paused')}
              title="Pause task"
              className="ml-0.5 flex items-center gap-1 rounded-md bg-cf-warning/15 px-2 py-0.5 text-[11px] font-medium text-cf-warning transition-colors hover:bg-cf-warning/25"
            >
              <Pause className="h-2.5 w-2.5 fill-current" />
              <span>Pause</span>
            </button>
          )}
        </div>
      </div>

      {showFiles && <TaskFileChangesList fileChanges={fileChanges} onOpenFile={onOpenFile} />}
      {showHistory && <SessionHistoryList sessions={sessions} />}
    </div>
  );
}
