import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Task, TaskPriority } from '@codeflow/shared';

interface TaskFormData {
  title: string;
  description?: string;
  priority: TaskPriority;
  tags?: string[];
  dueDate?: number | null;
}

interface CreateTaskDialogProps {
  initialTask?: Task | null;
  onClose: () => void;
  onSubmit: (data: TaskFormData) => void;
}

function timestampToDateInput(ts?: number): string {
  if (!ts) return '';
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateInputToTimestamp(value: string): number | null {
  if (!value) return null;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

export function CreateTaskDialog({ initialTask, onClose, onSubmit }: CreateTaskDialogProps) {
  const isEditing = Boolean(initialTask);
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [priority, setPriority] = useState<TaskPriority>(initialTask?.priority ?? 'medium');
  const [dueDateStr, setDueDateStr] = useState(timestampToDateInput(initialTask?.dueDate));
  const [tagsText, setTagsText] = useState(initialTask?.tags.join(', ') ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setValidationError('Task title is required.');
      return;
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const parsedDueDate = dateInputToTimestamp(dueDateStr);

    onSubmit({
      title: trimmed,
      description: description.trim() || undefined,
      priority,
      tags: isEditing ? tags : tags.length > 0 ? tags : undefined,
      dueDate: isEditing ? parsedDueDate : (parsedDueDate ?? undefined),
    });
    onClose();
  };

  return (
    <div className="border-b border-cf-border bg-cf-surface p-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-cf-text">
          {isEditing ? 'Edit Task' : 'New Task'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-cf-muted hover:bg-cf-elevated hover:text-cf-text"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <div>
          <input
            type="text"
            autoFocus
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Task title (required)"
            className="w-full rounded border border-cf-border bg-cf-bg px-2.5 py-1.5 text-xs text-cf-text placeholder:text-cf-muted focus:border-cf-accent focus:outline-none"
          />
          {validationError && <p className="mt-1 text-[11px] text-cf-danger">{validationError}</p>}
        </div>

        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description (optional)"
          className="w-full resize-none rounded border border-cf-border bg-cf-bg px-2.5 py-1.5 text-xs text-cf-text placeholder:text-cf-muted focus:border-cf-accent focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="rounded border border-cf-border bg-cf-bg px-2 py-1.5 text-xs text-cf-text focus:border-cf-accent focus:outline-none"
          >
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
            <option value="urgent">Urgent</option>
          </select>

          <input
            type="date"
            aria-label="Deadline"
            value={dueDateStr}
            onChange={(e) => setDueDateStr(e.target.value)}
            className="rounded border border-cf-border bg-cf-bg px-2 py-1.5 text-xs text-cf-text focus:border-cf-accent focus:outline-none"
          />
        </div>

        <input
          type="text"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
          placeholder="Tags (comma-separated, optional)"
          className="w-full rounded border border-cf-border bg-cf-bg px-2.5 py-1.5 text-xs text-cf-text placeholder:text-cf-muted focus:border-cf-accent focus:outline-none"
        />

        <div className="flex justify-end gap-1.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-cf-border px-2.5 py-1 text-xs text-cf-muted hover:bg-cf-elevated hover:text-cf-text"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded bg-cf-accent px-3 py-1 text-xs font-medium text-cf-bg hover:bg-cf-accentHover"
          >
            {isEditing ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </div>
  );
}
