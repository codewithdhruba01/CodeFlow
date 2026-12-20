import { formatDuration, type WorkSessionWithSegments } from '@codeflow/shared';

interface SessionHistoryListProps {
  sessions: WorkSessionWithSegments[];
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function SessionHistoryList({ sessions }: SessionHistoryListProps) {
  if (sessions.length === 0) {
    return (
      <p className="mt-2.5 border-t border-cf-border/60 pt-2 text-[11px] text-cf-muted">
        No recorded work sessions yet.
      </p>
    );
  }

  return (
    <div className="mt-2.5 border-t border-cf-border/60 pt-2.5">
      <div className="relative flex items-center gap-2.5 pb-1.5 pl-0.5">
        <span className="relative z-10 h-2.5 w-2.5 shrink-0 rounded-full border border-dashed border-cf-muted bg-cf-bg" />
        <div className="flex flex-1 items-center justify-between text-[11px]">
          <span className="font-medium text-cf-text">Sessions</span>
          <span className="rounded-full bg-cf-elevated px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-cf-muted">
            {sessions.length}
          </span>
        </div>
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-[5.5px] top-3.5 w-px border-l border-dashed border-cf-muted/40"
        />
      </div>

      <div className="max-h-36 overflow-y-auto pr-0.5">
        {sessions.map((session, idx) => {
          const sessionNumber = sessions.length - idx;
          const nonActiveMs = session.pausedDuration + session.idleDuration;
          const isFirst = idx === 0;
          const isLast = idx === sessions.length - 1;

          return (
            <div
              key={session.id}
              className="relative flex items-center gap-2.5 py-1 pl-0.5 pr-1 text-[10px]"
            >
              <span
                aria-hidden="true"
                className={`absolute left-[5.5px] w-px bg-cf-border ${
                  isLast ? 'bottom-1/2 top-0' : 'bottom-0 top-0'
                }`}
              />
              {isFirst ? (
                <span className="relative z-10 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-cf-text bg-cf-bg" />
              ) : (
                <span className="relative z-10 ml-[1px] h-2 w-2 shrink-0 rounded-full bg-cf-muted/70" />
              )}

              <div className="flex flex-1 items-center justify-between gap-2">
                <div>
                  <span className="font-medium text-cf-text">#{sessionNumber}</span>
                  <span className="ml-1.5 text-cf-muted">
                    {formatTime(session.startedAt)}
                    {session.endedAt ? ` – ${formatTime(session.endedAt)}` : ' (Open)'}
                  </span>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <span className="text-cf-text">{formatDuration(session.activeDuration)}</span>
                  {nonActiveMs > 0 && (
                    <span className="ml-1.5 text-cf-muted">
                      +{formatDuration(nonActiveMs)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
