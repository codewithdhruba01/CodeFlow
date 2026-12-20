import { FileCode2 } from 'lucide-react';
import type { FileChangeType, TaskFileChange } from '@codeflow/shared';

interface TaskFileChangesListProps {
  fileChanges: TaskFileChange[];
  onOpenFile: (relativePath: string) => void;
}

const CHANGE_BADGE: Record<FileChangeType, { label: string; dot: string; text: string }> = {
  M: { label: 'M', dot: 'bg-cf-warning', text: 'text-cf-warning' },
  A: { label: 'A', dot: 'bg-cf-success', text: 'text-cf-success' },
  D: { label: 'D', dot: 'bg-cf-danger', text: 'text-cf-danger' },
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
    <div className="mt-2.5 border-t border-cf-border/60 pt-2.5">
      {/* Graph header node (dashed circle like Outgoing Changes) */}
      <div className="relative flex items-center gap-2.5 pb-1.5 pl-0.5">
        <span className="relative z-10 h-2.5 w-2.5 shrink-0 rounded-full border border-dashed border-cf-muted bg-cf-bg" />
        <div className="flex flex-1 items-center justify-between text-[11px]">
          <span className="font-medium text-cf-text">File Changes</span>
          <span className="rounded-full bg-cf-elevated px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-cf-muted">
            {fileChanges.length}
          </span>
        </div>
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-[5.5px] top-3.5 w-px border-l border-dashed border-cf-muted/40"
        />
      </div>

      {/* Vertical graph rows */}
      <div className="max-h-44 overflow-y-auto pr-0.5">
        {fileChanges.map((item, idx) => {
          const { fileName, dirPath } = splitPath(item.relativePath);
          const badge = CHANGE_BADGE[item.changeType];
          const isFirst = idx === 0;
          const isLast = idx === fileChanges.length - 1;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenFile(item.relativePath)}
              title={item.relativePath}
              className="group/row relative flex w-full items-center gap-2.5 rounded-md py-1 pl-0.5 pr-1.5 text-left transition-colors hover:bg-cf-bg/80"
            >
              {/* Vertical rail */}
              <span
                aria-hidden="true"
                className={`absolute left-[5.5px] w-px bg-cf-border ${
                  isLast ? 'bottom-1/2 top-0' : 'bottom-0 top-0'
                }`}
              />

              {/* Node dot (hollow ring for latest, solid dot for previous) */}
              {isFirst ? (
                <span className="relative z-10 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-cf-text bg-cf-bg" />
              ) : (
                <span
                  className={`relative z-10 ml-[1px] h-2 w-2 shrink-0 rounded-full ${badge.dot}`}
                />
              )}

              <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${getExtColor(fileName)}`} />
                  <span
                    className={`truncate text-[11px] ${
                      isFirst ? 'font-semibold text-cf-text' : 'font-medium text-cf-text/90'
                    }`}
                  >
                    {fileName}
                  </span>
                  {dirPath && (
                    <span className="truncate text-[10px] text-cf-muted">{dirPath}</span>
                  )}
                </div>

                <span
                  className={`shrink-0 rounded px-1 py-0.5 font-mono text-[10px] font-semibold ${badge.text}`}
                >
                  {badge.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
