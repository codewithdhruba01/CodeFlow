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
    <div className="space-y-2 border-b border-cf-border bg-cf-surface/40 px-3 py-2">
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-cf-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search tasks or #tags..."
            className="w-full rounded border border-cf-border bg-cf-bg py-1 pl-6 pr-6 text-[11px] text-cf-text placeholder:text-cf-muted focus:border-cf-accent focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchQueryChange('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-cf-muted hover:text-cf-text"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded border border-cf-border bg-cf-bg px-1.5 py-1">
          <ArrowUpDown className="h-3 w-3 text-cf-muted" />
          <select
            aria-label="Sort tasks"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as TaskSortBy)}
            className="bg-transparent text-[11px] text-cf-text focus:outline-none"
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

      <div className="flex flex-wrap gap-1">
        {FILTER_OPTIONS.map((opt) => {
          const active = statusFilter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onStatusFilterChange(opt.value)}
              className={`rounded px-2 py-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-cf-accent text-cf-bg'
                  : 'border border-cf-border bg-cf-bg text-cf-muted hover:text-cf-text'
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
