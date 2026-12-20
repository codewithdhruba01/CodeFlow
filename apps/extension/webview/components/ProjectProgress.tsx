import { formatDuration, type ProjectStats } from '@codeflow/shared';

interface ProjectProgressProps {
  stats: ProjectStats;
}

export function ProjectProgress({ stats }: ProjectProgressProps) {
  return (
    <section className="border-b border-cf-border bg-cf-surface/60 px-3 py-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-cf-muted">Progress</span>
        <span className="font-mono text-cf-text">
          {stats.doneTasks}/{stats.totalTasks} ({stats.completionPercentage}%)
        </span>
      </div>

      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-cf-elevated">
        <div
          className="h-full rounded-full bg-cf-accent transition-all duration-300"
          style={{ width: `${stats.completionPercentage}%` }}
        />
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded border border-cf-border bg-cf-bg px-1.5 py-1">
          <div className="text-[10px] uppercase tracking-wider text-cf-muted">Todo</div>
          <div className="font-mono text-xs font-semibold text-cf-text">{stats.todoTasks}</div>
        </div>
        <div className="rounded border border-cf-border bg-cf-bg px-1.5 py-1">
          <div className="text-[10px] uppercase tracking-wider text-cf-muted">Active</div>
          <div className="font-mono text-xs font-semibold text-cf-accent">
            {stats.inProgressTasks}
          </div>
        </div>
        <div className="rounded border border-cf-border bg-cf-bg px-1.5 py-1">
          <div className="text-[10px] uppercase tracking-wider text-cf-muted">Tracked</div>
          <div className="font-mono text-xs font-semibold text-cf-text">
            {formatDuration(stats.totalTrackedMs)}
          </div>
        </div>
      </div>
    </section>
  );
}
