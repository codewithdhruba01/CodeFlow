import * as vscode from 'vscode';
import { CodeFlowSidebarProvider } from '../providers/sidebarProvider.js';

export function registerCommands(
  context: vscode.ExtensionContext,
  sidebarProvider: CodeFlowSidebarProvider,
): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('codeflow.openSidebar', async () => {
      await vscode.commands.executeCommand('workbench.view.extension.codeflow-sidebar');
    }),

    vscode.commands.registerCommand('codeflow.createTask', async () => {
      await vscode.commands.executeCommand('workbench.view.extension.codeflow-sidebar');
      sidebarProvider.openCreateTaskDialog();
    }),

    vscode.commands.registerCommand('codeflow.refresh', async () => {
      await sidebarProvider.syncWorkspaceProjects();
    }),
  );
}
