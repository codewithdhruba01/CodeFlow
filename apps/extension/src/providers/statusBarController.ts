import * as vscode from 'vscode';
import {
  computeSegmentDurations,
  formatDuration,
  type Task,
  type WorkSessionWithSegments,
} from '@codeflow/shared';

export class StatusBarController implements vscode.Disposable {
  private readonly item: vscode.StatusBarItem;
  private activeSession: WorkSessionWithSegments | null = null;
  private activeTask: Task | null = null;
  private tickTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    this.item.command = 'codeflow.timerMenu';
    this.render();
    this.item.show();
  }

  update(session: WorkSessionWithSegments | null, task: Task | null): void {
    this.activeSession = session;
    this.activeTask = task;

    if (session && session.status === 'active') {
      this.startTicking();
    } else {
      this.stopTicking();
    }
    this.render();
  }

  private startTicking(): void {
    if (this.tickTimer) {
      return;
    }
    this.tickTimer = setInterval(() => {
      this.render();
    }, 1000);
  }

  private stopTicking(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  private render(): void {
    if (this.activeSession && this.activeSession.status === 'active' && this.activeTask) {
      const { activeMs } = computeSegmentDurations(this.activeSession.segments, Date.now());
      this.item.text = `$(pulse) CodeFlow | ${formatDuration(activeMs)} | Tracking`;
      this.item.tooltip = `Tracking: ${this.activeTask.title} (Click for timer controls)`;
      return;
    }

    if (this.activeTask && this.activeTask.status === 'paused') {
      this.item.text = `$(debug-pause) CodeFlow | ${formatDuration(this.activeTask.totalDuration)} | Paused`;
      this.item.tooltip = `Paused: ${this.activeTask.title} (Click for timer controls)`;
      return;
    }

    this.item.text = '$(clock) CodeFlow | Ready';
    this.item.tooltip = 'Click to open CodeFlow sidebar or start a task';
  }

  dispose(): void {
    this.stopTicking();
    this.item.dispose();
  }
}
