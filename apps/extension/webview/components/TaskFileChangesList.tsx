import { FileCode2 } from 'lucide-react';
import type { FileChangeType, TaskFileChange } from '@codeflow/shared';

interface TaskFileChangesListProps {
  fileChanges: TaskFileChange[];
  onOpenFile: (relativePath: string) => void;
}

const CHANGE_BADGE: Record<FileChangeType, { label: string; color: string }> = {
  M: { label: 'M', color: 'text-cf-warning' },
  A: { label: 'A', color: 'text-cf-success' },
  D: { label: 'D', color: 'text-cf-danger' },
};

function getExtColor(fileName: string): string {
  if (fileName.endsWith('.ts') || fileName.endsWith('.tsx')) return 'text-sky-400';
  if (fileName.endsWith('.js') || fileName.endsWith('.mjs') || fileName.endsWith('.cjs')) {
    return 'text-amber-400';
  }
  if (fileName.endsWith('.css') || fileName.endsWith('.scss')) return 'text-purple-400';
  if (fileName.endsWith('.json')) return 'text-emerald-400';
  if (fileName.endsWith('.yaml') || fileName.endsWith('.yml')) return 'text-rose-400';
  return 'text-cf-muted';
}

function splitPath(relPath: string): { fileName: string; dirPath: string } {
  const idx = relPath.lastIndexOf('/');
  if (idx < 0) {
    return { fileName: relPath, dirPath: '' };
  }
  return {
    fileName: relPath.slice(idx + 1),
    dirPath: relPath.slice(0, idx),
  };
}

export function TaskFileChangesList({ fileChanges, onOpenFile }: TaskFileChangesListProps) {
  if (fileChanges.length === 0) {
    return (
      <p className="mt-2.5 border-t border-cf-border/60 pt-2 text-[11px] text-cf-muted">
        No modified files recorded for this task yet.
      </p>
    );
  }

  return (
    <div className="mt-2.5 space-y-1.5 border-t border-cf-border/60 pt-2.5">
      <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-cf-muted">
        <span>Changed Files</span>
        <span className="font-mono tabular-nums">{fileChanges.length}</span>
      </div>

      <div className="max-h-40 space-y-0.5 overflow-y-auto pr-0.5">
        {fileChanges.map((item) => {
          const { fileName, dirPath } = splitPath(item.relativePath);
          const badge = CHANGE_BADGE[item.changeType];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenFile(item.relativePath)}
              title={item.relativePath}
              className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-cf-bg/90"
            >
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${getExtColor(fileName)}`} />
                <span className="truncate text-[11px] font-medium text-cf-text">{fileName}</span>
                {dirPath && (
                  <span className="truncate text-[10px] text-cf-muted">{dirPath}</span>
                )}
              </div>
              <span className={`shrink-0 font-mono text-[10px] font-semibold ${badge.color}`}>
                {badge.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
