import { Code2, FolderGit2, Plus, RefreshCw, Settings } from 'lucide-react';
import type { Project } from '@codeflow/shared';

interface HeaderProps {
  currentProject: Project | null;
  projects: Project[];
  onSelectProject: (projectId: string) => void;
  onOpenCreate: () => void;
  onRefresh: () => void;
  onOpenSettings: () => void;
}

export function Header({
  currentProject,
  projects,
  onSelectProject,
  onOpenCreate,
  onRefresh,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="border-b border-cf-border/80 bg-cf-bg px-3.5 pb-3 pt-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-cf-accent/10 text-cf-accent ring-1 ring-cf-accent/20">
            <Code2 className="h-3.5 w-3.5" />
          </div>
          <span className="text-[13px] font-semibold tracking-tight text-cf-text">CodeFlow</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onRefresh}
            title="Refresh workspace"
            className="rounded-md p-1.5 text-cf-muted transition-colors hover:bg-cf-surface hover:text-cf-text"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="rounded-md p-1.5 text-cf-muted transition-colors hover:bg-cf-surface hover:text-cf-text"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenCreate}
            title="New Task"
            className="ml-1 flex items-center gap-1 rounded-md bg-cf-text px-2.5 py-1 text-[11px] font-medium text-cf-bg transition-opacity hover:opacity-90"
          >
            <Plus className="h-3 w-3 stroke-[2.5]" />
            <span>New</span>
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-cf-border bg-cf-surface/70 px-2.5 py-1.5 transition-colors focus-within:border-cf-accent/40">
        <FolderGit2 className="h-3.5 w-3.5 shrink-0 text-cf-muted" />
        {projects.length > 0 ? (
          <select
            aria-label="Current project"
            value={currentProject?.id ?? ''}
            onChange={(e) => onSelectProject(e.target.value)}
            className="w-full cursor-pointer bg-transparent text-xs font-medium text-cf-text focus:outline-none"
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id} className="bg-cf-surface text-cf-text">
                {project.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="truncate text-xs text-cf-muted">No workspace folder opened</span>
        )}
      </div>
    </header>
  );
}
