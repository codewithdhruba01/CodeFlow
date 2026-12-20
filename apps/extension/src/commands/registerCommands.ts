import * as vscode from 'vscode';
import type { TaskService } from '../core/taskService.js';
import { CodeFlowSidebarProvider } from '../providers/sidebarProvider.js';
import type { TimeTrackingService } from '../tracking/timeTrackingService.js';

export function registerCommands(
  context: vscode.ExtensionContext,
  sidebarProvider: CodeFlowSidebarProvider,
  timeTrackingService: TimeTrackingService,
  taskService: TaskService,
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

    vscode.commands.registerCommand('codeflow.timerMenu', async () => {
      const activeSession = await timeTrackingService.getActiveSession();
      if (!activeSession) {
        await vscode.commands.executeCommand('workbench.view.extension.codeflow-sidebar');
        return;
      }

      const tasks = await taskService.listTasks('');
      void tasks;

      const choice = await vscode.window.showQuickPick(
        [
          { label: '$(debug-pause) Pause Current Task', action: 'pause' as const },
          { label: '$(check) Complete Current Task', action: 'complete' as const },
          { label: '$(layout-sidebar-left) Open CodeFlow Sidebar', action: 'open' as const },
        ],
        { placeHolder: 'CodeFlow Timer Controls' },
      );

      if (!choice) {
        return;
      }

      if (choice.action === 'pause') {
        await timeTrackingService.pauseTask(activeSession.taskId, 'paused');
        await sidebarProvider.pushState();
      } else if (choice.action === 'complete') {
        await timeTrackingService.completeTask(activeSession.taskId);
        await sidebarProvider.pushState();
      } else {
        await vscode.commands.executeCommand('workbench.view.extension.codeflow-sidebar');
      }
    }),
  );
}
