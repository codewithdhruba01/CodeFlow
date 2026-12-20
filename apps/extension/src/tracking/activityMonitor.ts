import * as vscode from 'vscode';

const LAST_HEARTBEAT_KEY = 'codeflow.lastHeartbeat.v1';
const CHECK_INTERVAL_MS = 15_000;
const HEARTBEAT_PERSIST_THROTTLE_MS = 15_000;

export interface ActivityMonitorOptions {
  state: vscode.Memento;
  isTrackingActive: () => Promise<boolean>;
  onIdleDetected: (lastActivityAt: number) => Promise<void>;
}

/**
 * Observes editor activity timestamps (never keystroke or source-code contents)
 * and triggers idle detection when the configured threshold is exceeded.
 */
export class ActivityMonitor implements vscode.Disposable {
  private lastActivityAt = Date.now();
  private lastPersistedAt = 0;
  private idleHandledForCurrentStreak = false;
  private readonly disposables: vscode.Disposable[] = [];
  private readonly checkTimer: NodeJS.Timeout;

  constructor(private readonly options: ActivityMonitorOptions) {
    this.disposables.push(
      vscode.window.onDidChangeActiveTextEditor(() => this.recordActivity()),
      vscode.workspace.onDidChangeTextDocument(() => this.recordActivity()),
      vscode.window.onDidChangeWindowState((e) => {
        if (e.focused) {
          this.recordActivity();
        }
      }),
      vscode.workspace.onDidChangeWorkspaceFolders(() => this.recordActivity()),
    );

    this.checkTimer = setInterval(() => {
      void this.checkIdle();
    }, CHECK_INTERVAL_MS);
  }

  getLastRecordedHeartbeat(): number | undefined {
    return this.options.state.get<number>(LAST_HEARTBEAT_KEY);
  }

  recordActivity(): void {
    const now = Date.now();
    this.lastActivityAt = now;
    this.idleHandledForCurrentStreak = false;

    if (now - this.lastPersistedAt >= HEARTBEAT_PERSIST_THROTTLE_MS) {
      this.lastPersistedAt = now;
      void this.options.state.update(LAST_HEARTBEAT_KEY, now);
    }
  }

  private async checkIdle(): Promise<void> {
    if (this.idleHandledForCurrentStreak) {
      return;
    }

    const active = await this.options.isTrackingActive();
    if (!active) {
      return;
    }

    const thresholdMinutes = vscode.workspace
      .getConfiguration('codeflow')
      .get<number>('idleThresholdMinutes', 5);
    const thresholdMs = Math.max(1, thresholdMinutes) * 60_000;

    if (Date.now() - this.lastActivityAt >= thresholdMs) {
      this.idleHandledForCurrentStreak = true;
      await this.options.onIdleDetected(this.lastActivityAt);
    }
  }

  dispose(): void {
    clearInterval(this.checkTimer);
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
