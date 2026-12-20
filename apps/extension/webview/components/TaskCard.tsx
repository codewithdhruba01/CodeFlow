import { CheckCircle2, Clock, Pause, Play, RotateCcw, Trash2 } from 'lucide-react';
import { formatDuration, type Task, type TaskPriority, type TaskStatus } from '@codeflow/shared';

interface TaskCardProps {
  task: Task;
  isActive: boolean;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
  onDelete: (taskId: string) => void;
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: 'text-cf-muted border-cf-border',
  medium: 'text-cf-accent border-cf-accent/30',
  high: 'text-cf-warning border-cf-warning/30',
  urgent: 'text-cf-danger border-cf-danger/30',
};

export function TaskCard({ task, isActive, onUpdateStatus, onDelete }: TaskCardProps) {
  const isDone = task.status === 'done';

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
              <span className="h-2 w-2 shrink-0 rounded-full bg-cf-accent" title="Active task" />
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

      {task.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-cf-bg px-1.5 py-0.5 text-[10px] text-cf-muted"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between border-t border-cf-border/60 pt-2">
        <div className="flex items-center gap-1 font-mono text-[11px] text-cf-muted">
          <Clock className="h-3 w-3" />
          <span>{formatDuration(task.totalDuration)}</span>
        </div>

        <div className="flex items-center gap-1">
          {!isDone && task.status !== 'in_progress' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(task.id, 'in_progress')}
              title="Start working"
              className="flex items-center gap-1 rounded bg-cf-accent/15 px-2 py-0.5 text-[11px] font-medium text-cf-accent hover:bg-cf-accent/25"
            >
              <Play className="h-3 w-3" />
              <span>Start</span>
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
    </div>
  );
}
