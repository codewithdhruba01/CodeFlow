import * as vscode from 'vscode';
import type { WorkspaceInfo } from './projectService.js';

export function detectPrimaryWorkspace(): WorkspaceInfo | null {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    return null;
  }

  const primary = folders[0];
  if (!primary) {
    return null;
  }

  return {
    name: primary.name,
    workspaceUri: primary.uri.toString(),
  };
}

export function detectAllWorkspaces(): WorkspaceInfo[] {
  const folders = vscode.workspace.workspaceFolders ?? [];
  return folders.map((folder) => ({
    name: folder.name,
    workspaceUri: folder.uri.toString(),
  }));
}
