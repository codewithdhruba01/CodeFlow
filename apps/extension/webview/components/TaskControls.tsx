import { ArrowUpDown, Search, X } from 'lucide-react';
import type { TaskSortBy, TaskStatusFilter } from '@codeflow/shared';

interface TaskControlsProps {
  statusFilter: TaskStatusFilter;
  sortBy: TaskSortBy;
  searchQuery: string;
  onStatusFilterChange: (filter: TaskStatusFilter) => void;
  onSortByChange: (sortBy: TaskSortBy) => void;
  onSearchQueryChange: (query: string) => void;
}

const FILTER_OPTIONS: { value: TaskStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'todo', label: 'Todo' },
  { value: 'in_progress', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'done', label: 'Done' },
];

export function TaskControls({
  statusFilter,
  sortBy,
  searchQuery,
  onStatusFilterChange,
  onSortByChange,
  onSearchQueryChange,
}: TaskControlsProps) {
  return (
    <div className="space-y-2 border-b border-cf-border/80 bg-cf-bg px-3.5 py-2.5">
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-cf-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search tasks..."
            className="w-full rounded-lg border border-cf-border bg-cf-surface/70 py-1 pl-7 pr-6 text-[11px] text-cf-text placeholder:text-cf-muted transition-colors focus:border-cf-accent/50 focus:bg-cf-surface focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchQueryChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-cf-muted hover:text-cf-text"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-cf-border bg-cf-surface/70 px-2 py-1">
          <ArrowUpDown className="h-3 w-3 text-cf-muted" />
          <select
            aria-label="Sort tasks"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as TaskSortBy)}
            className="cursor-pointer bg-transparent text-[11px] text-cf-text focus:outline-none"
          >
            <option value="created_desc" className="bg-cf-surface">
              Newest
            </option>
            <option value="created_asc" className="bg-cf-surface">
              Oldest
            </option>
            <option value="priority_desc" className="bg-cf-surface">
              Priority
            </option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-1 rounded-lg bg-cf-surface/80 p-0.5 ring-1 ring-cf-border/70">
        {FILTER_OPTIONS.map((opt) => {
          const active = statusFilter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onStatusFilterChange(opt.value)}
              className={`rounded-md py-1 text-[10px] font-medium transition-all ${
                active
                  ? 'bg-cf-elevated text-cf-text shadow-sm ring-1 ring-white/10'
                  : 'text-cf-muted hover:text-cf-text'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
