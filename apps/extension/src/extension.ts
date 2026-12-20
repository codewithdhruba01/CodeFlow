import * as vscode from 'vscode';
import { registerCommands } from './commands/registerCommands.js';
import { ProjectService } from './core/projectService.js';
import { TaskService } from './core/taskService.js';
import { CodeFlowSidebarProvider } from './providers/sidebarProvider.js';
import { StatusBarController } from './providers/statusBarController.js';
import { createSqliteRepositories } from './storage/sqliteStore.js';
import { ActivityMonitor } from './tracking/activityMonitor.js';
import { TaskFileTracker } from './tracking/taskFileTracker.js';
import { TimeTrackingService } from './tracking/timeTrackingService.js';
import { Logger } from './utils/logger.js';

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const logger = new Logger('CodeFlow');
  context.subscriptions.push(logger);

  logger.info('Activating CodeFlow extension...');

  const { db, projectRepo, taskRepo, sessionRepo, fileChangeRepo } =
    await createSqliteRepositories(context, logger);
  context.subscriptions.push({
    dispose: () => {
      void db.close();
    },
  });
  const projectService = new ProjectService(projectRepo);
  const taskService = new TaskService(taskRepo);
  const timeTrackingService = new TimeTrackingService(sessionRepo, taskRepo);
  const statusBar = new StatusBarController();
  context.subscriptions.push(statusBar);

  const sidebarProvider = new CodeFlowSidebarProvider(
    context.extensionUri,
    projectService,
    taskService,
    timeTrackingService,
    fileChangeRepo,
    logger,
    (snapshot) => {
      const activeOrPausedTask =
        snapshot.tasks.find((t) => t.id === snapshot.activeTaskId) ??
        snapshot.tasks.find((t) => t.status === 'paused') ??
        null;
      statusBar.update(snapshot.activeSession, activeOrPausedTask);
    },
  );

  const activityMonitor = new ActivityMonitor({
    state: context.globalState,
    isTrackingActive: async () => (await timeTrackingService.getActiveSession()) !== null,
    onIdleDetected: async (lastActivityAt) => {
      const active = await timeTrackingService.getActiveSession();
      if (!active) {
        return;
      }

      logger.info(`Idle threshold reached for task ${active.taskId}; pausing session.`);
      await timeTrackingService.pauseTask(active.taskId, 'idle', lastActivityAt);
      await sidebarProvider.pushState();

      const action = await vscode.window.showInformationMessage(
        'CodeFlow detected inactivity and paused active time tracking.',
        'Resume',
      );
      if (action === 'Resume') {
        await timeTrackingService.resumeTask(active.taskId);
        await sidebarProvider.pushState();
      }
    },
  });
  context.subscriptions.push(activityMonitor);

  const taskFileTracker = new TaskFileTracker(fileChangeRepo, timeTrackingService, async () => {
    await sidebarProvider.pushState();
  });
  context.subscriptions.push(taskFileTracker);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(CodeFlowSidebarProvider.viewType, sidebarProvider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
  );

  registerCommands(context, sidebarProvider, timeTrackingService, taskService);

  context.subscriptions.push(
    vscode.workspace.onDidChangeWorkspaceFolders(async () => {
      logger.info('Workspace folders changed, syncing CodeFlow projects...');
      await sidebarProvider.syncWorkspaceProjects();
    }),
  );

  const interrupted = await timeTrackingService.recoverInterruptedSessionsOnStartup(
    activityMonitor.getLastRecordedHeartbeat(),
  );

  await sidebarProvider.syncWorkspaceProjects();

  if (interrupted) {
    logger.info(`Detected interrupted session for task "${interrupted.task.title}".`);
    void vscode.window
      .showInformationMessage(
        `CodeFlow recovered an interrupted session for "${interrupted.task.title}".`,
        'Resume',
        'Discard',
      )
      .then(async (choice) => {
        if (choice === 'Resume') {
          await timeTrackingService.resumeSession(interrupted.session.id);
          await sidebarProvider.pushState();
        } else if (choice === 'Discard') {
          await timeTrackingService.discardInterruptedSession(interrupted.session.id);
          await sidebarProvider.pushState();
        }
      });
  }

  logger.info('CodeFlow extension activated.');
}

export function deactivate(): void {
  // Disposables are cleaned up via context.subscriptions
}
