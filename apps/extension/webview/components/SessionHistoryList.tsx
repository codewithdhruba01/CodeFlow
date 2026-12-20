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
    <div className="mt-2.5 space-y-1.5 border-t border-cf-border/60 pt-2.5">
      <div className="text-[10px] font-medium uppercase tracking-wider text-cf-muted">
        Sessions ({sessions.length})
      </div>
      <div className="max-h-36 space-y-1 overflow-y-auto pr-0.5">
        {sessions.map((session, idx) => {
          const sessionNumber = sessions.length - idx;
          const nonActiveMs = session.pausedDuration + session.idleDuration;
          return (
            <div
              key={session.id}
              className="flex items-center justify-between rounded-lg bg-cf-bg/80 px-2.5 py-1.5 text-[10px]"
            >
              <div>
                <span className="font-medium text-cf-text">#{sessionNumber}</span>
                <span className="ml-1.5 text-cf-muted">
                  {formatTime(session.startedAt)}
                  {session.endedAt ? ` – ${formatTime(session.endedAt)}` : ' (Open)'}
                </span>
              </div>
              <div className="text-right font-mono tabular-nums">
                <span className="text-cf-accent">{formatDuration(session.activeDuration)}</span>
                {nonActiveMs > 0 && (
                  <span className="ml-1.5 text-cf-muted">
                    +{formatDuration(nonActiveMs)} paused
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
