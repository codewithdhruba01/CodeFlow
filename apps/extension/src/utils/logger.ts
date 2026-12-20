import * as vscode from 'vscode';

export class Logger {
  private readonly channel: vscode.OutputChannel;

  constructor(name = 'CodeFlow') {
    this.channel = vscode.window.createOutputChannel(name);
  }

  info(message: string): void {
    this.channel.appendLine(`[INFO ${new Date().toISOString()}] ${message}`);
  }

  warn(message: string): void {
    this.channel.appendLine(`[WARN ${new Date().toISOString()}] ${message}`);
  }

  error(message: string, err?: unknown): void {
    const details = err instanceof Error ? `: ${err.stack ?? err.message}` : err ? `: ${String(err)}` : '';
    this.channel.appendLine(`[ERROR ${new Date().toISOString()}] ${message}${details}`);
  }

  dispose(): void {
    this.channel.dispose();
  }
}
