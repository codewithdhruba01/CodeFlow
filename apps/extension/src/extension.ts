import * as vscode from 'vscode';
import { registerCommands } from './commands/registerCommands.js';
import { ProjectService } from './core/projectService.js';
import { TaskService } from './core/taskService.js';
import { CodeFlowSidebarProvider } from './providers/sidebarProvider.js';
import { createMementoRepositories } from './storage/extensionStateStore.js';
import { Logger } from './utils/logger.js';

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const logger = new Logger('CodeFlow');
  context.subscriptions.push(logger);

  logger.info('Activating CodeFlow extension...');

  const { projectRepo, taskRepo } = createMementoRepositories(context.globalState);
  const projectService = new ProjectService(projectRepo);
  const taskService = new TaskService(taskRepo);

  const sidebarProvider = new CodeFlowSidebarProvider(
    context.extensionUri,
    projectService,
    taskService,
    logger,
  );

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(CodeFlowSidebarProvider.viewType, sidebarProvider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
  );

  registerCommands(context, sidebarProvider);

  context.subscriptions.push(
    vscode.workspace.onDidChangeWorkspaceFolders(async () => {
      logger.info('Workspace folders changed, syncing CodeFlow projects...');
      await sidebarProvider.syncWorkspaceProjects();
    }),
  );

  await sidebarProvider.syncWorkspaceProjects();
  logger.info('CodeFlow extension activated.');
}

export function deactivate(): void {
  // Disposables are cleaned up via context.subscriptions
}
