import { formatDuration, type ProjectStats } from '@codeflow/shared';

interface ProjectProgressProps {
  stats: ProjectStats;
}

export function ProjectProgress({ stats }: ProjectProgressProps) {
  return (
    <section className="border-b border-cf-border/80 bg-cf-bg px-3.5 py-2.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-cf-muted">
          {stats.doneTasks} of {stats.totalTasks} completed
        </span>
        <span className="font-mono font-medium tabular-nums text-cf-text">
          {stats.completionPercentage}%
        </span>
      </div>

      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-cf-elevated">
        <div
          className="h-full rounded-full bg-cf-accent transition-all duration-300"
          style={{ width: `${stats.completionPercentage}%` }}
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-3">
          <span className="text-cf-muted">
            Todo <span className="font-mono tabular-nums text-cf-text">{stats.todoTasks}</span>
          </span>
          <span className="text-cf-muted">
            Active{' '}
            <span className="font-mono tabular-nums text-cf-accent">{stats.inProgressTasks}</span>
          </span>
        </div>
        <span className="font-mono tabular-nums text-cf-muted">
          {formatDuration(stats.totalTrackedMs)}
        </span>
      </div>
    </section>
  );
}
