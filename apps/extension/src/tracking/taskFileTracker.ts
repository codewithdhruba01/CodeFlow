import * as path from 'node:path';
import * as vscode from 'vscode';
import type { FileChangeType } from '@codeflow/shared';
import type { IFileChangeRepository } from '../storage/repositories.js';
import type { TimeTrackingService } from './timeTrackingService.js';

const IGNORED_SEGMENTS = new Set(['.git', 'node_modules', 'dist', 'out', '.next']);

function isIgnoredRelativePath(relPath: string): boolean {
  const normalized = relPath.replace(/\\/g, '/');
  if (normalized.startsWith('..') || path.isAbsolute(normalized)) {
    return true;
  }
  return normalized.split('/').some((segment) => IGNORED_SEGMENTS.has(segment));
}

/**
 * Records relative paths of files created, modified, or deleted while a task
 * session is active. Never reads or stores file contents.
 */
export class TaskFileTracker implements vscode.Disposable {
  private readonly disposables: vscode.Disposable[] = [];
  private readonly seenChanges = new Set<string>();

  constructor(
    private readonly fileChangeRepo: IFileChangeRepository,
    private readonly timeTrackingService: TimeTrackingService,
    private readonly onFileRecorded: () => Promise<void>,
  ) {
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((e) => {
        if (e.contentChanges.length > 0) {
          void this.handleUri(e.document.uri, 'M');
        }
      }),
      vscode.workspace.onDidSaveTextDocument((doc) => {
        void this.handleUri(doc.uri, 'M', true);
      }),
      vscode.workspace.onDidCreateFiles((e) => {
        for (const uri of e.files) {
          void this.handleUri(uri, 'A', true);
        }
      }),
      vscode.workspace.onDidDeleteFiles((e) => {
        for (const uri of e.files) {
          void this.handleUri(uri, 'D', true);
        }
      }),
      vscode.workspace.onDidRenameFiles((e) => {
        for (const item of e.files) {
          void this.handleUri(item.oldUri, 'D', true);
          void this.handleUri(item.newUri, 'A', true);
        }
      }),
    );
  }

  private async handleUri(
    uri: vscode.Uri,
    changeType: FileChangeType,
    forceUpdate = false,
  ): Promise<void> {
    if (uri.scheme !== 'file') {
      return;
    }

    const folder = vscode.workspace.getWorkspaceFolder(uri);
    if (!folder) {
      return;
    }

    const relativePath = vscode.workspace.asRelativePath(uri, false).replace(/\\/g, '/');
    if (!relativePath || isIgnoredRelativePath(relativePath)) {
      return;
    }

    const activeSession = await this.timeTrackingService.getActiveSession();
    if (!activeSession) {
      return;
    }

    const cacheKey = `${activeSession.taskId}:${relativePath}:${changeType}`;
    if (!forceUpdate && this.seenChanges.has(cacheKey)) {
      return;
    }

    this.seenChanges.add(cacheKey);
    await this.fileChangeRepo.recordChange(activeSession.taskId, relativePath, changeType);
    await this.onFileRecorded();
  }

  dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
