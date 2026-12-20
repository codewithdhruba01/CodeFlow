import * as crypto from 'node:crypto';
import * as vscode from 'vscode';
import type {
  CodeFlowStateSnapshot,
  ExtensionToWebviewMessage,
  Project,
  TaskFileChange,
  WebviewToExtensionMessage,
  WorkSessionWithSegments,
} from '@codeflow/shared';
import type { ProjectService } from '../core/projectService.js';
import type { TaskService } from '../core/taskService.js';
import { detectAllWorkspaces, detectPrimaryWorkspace } from '../core/workspaceDetector.js';
import type { IFileChangeRepository } from '../storage/repositories.js';
import type { TimeTrackingService } from '../tracking/timeTrackingService.js';
import type { Logger } from '../utils/logger.js';

export class CodeFlowSidebarProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'codeflow.tasksView';

  private view?: vscode.WebviewView;
  private selectedProjectId: string | null = null;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly projectService: ProjectService,
    private readonly taskService: TaskService,
    private readonly timeTrackingService: TimeTrackingService,
    private readonly fileChangeRepo: IFileChangeRepository,
    private readonly logger: Logger,
    private readonly onStateSynced?: (snapshot: CodeFlowStateSnapshot) => void,
  ) {}

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ): void {
    this.view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview')],
    };

    webviewView.webview.html = this.getHtmlForWebview(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(async (msg: WebviewToExtensionMessage) => {
      await this.handleMessage(msg);
    });
  }

  async syncWorkspaceProjects(): Promise<void> {
    const workspaces = detectAllWorkspaces();
    for (const ws of workspaces) {
      await this.projectService.ensureProjectForWorkspace(ws);
    }

    const primary = detectPrimaryWorkspace();
    if (primary) {
      const project = await this.projectService.ensureProjectForWorkspace(primary);
      this.selectedProjectId = project.id;
    }

    await this.pushState();
  }

  async pushState(): Promise<void> {
    const snapshot = await this.buildSnapshot();
    this.onStateSynced?.(snapshot);
    if (!this.view) {
      return;
    }

    this.postMessage({ type: 'state:sync', payload: snapshot });
  }

  openCreateTaskDialog(): void {
    this.postMessage({ type: 'ui:openCreateTask' });
  }

  private async handleMessage(msg: WebviewToExtensionMessage): Promise<void> {
    try {
      switch (msg.type) {
        case 'webview:ready':
        case 'ui:refresh': {
          await this.syncWorkspaceProjects();
          break;
        }
        case 'project:select': {
          const project = await this.projectService.getProjectById(msg.payload.projectId);
          if (project) {
            this.selectedProjectId = project.id;
            await this.pushState();
          }
          break;
        }
        case 'task:create': {
          const project = await this.resolveActiveProject();
          if (!project) {
            this.postMessage({
              type: 'error:notify',
              payload: { message: 'Open a folder or workspace before creating a task.' },
            });
            return;
          }

          await this.taskService.createTask({
            projectId: project.id,
            title: msg.payload.title,
            description: msg.payload.description,
            priority: msg.payload.priority,
            tags: msg.payload.tags,
            dueDate: msg.payload.dueDate,
          });
          await this.pushState();
          break;
        }
        case 'task:update': {
          await this.taskService.updateTask(msg.payload.taskId, msg.payload.updates);
          await this.pushState();
          break;
        }
        case 'task:updateStatus': {
          const { taskId, status } = msg.payload;
          if (status === 'in_progress') {
            await this.timeTrackingService.resumeTask(taskId);
          } else if (status === 'paused') {
            await this.timeTrackingService.pauseTask(taskId, 'paused');
          } else if (status === 'done') {
            await this.timeTrackingService.completeTask(taskId);
          } else {
            await this.timeTrackingService.reopenTask(taskId);
          }
          await this.pushState();
          break;
        }
        case 'session:start': {
          await this.timeTrackingService.startTask(msg.payload.taskId);
          await this.pushState();
          break;
        }
        case 'session:pause': {
          await this.timeTrackingService.pauseTask(msg.payload.taskId, 'paused');
          await this.pushState();
          break;
        }
        case 'session:resume': {
          await this.timeTrackingService.resumeTask(msg.payload.taskId);
          await this.pushState();
          break;
        }
        case 'session:recoverResume': {
          await this.timeTrackingService.resumeSession(msg.payload.sessionId);
          await this.pushState();
          break;
        }
        case 'session:recoverDiscard': {
          await this.timeTrackingService.discardInterruptedSession(msg.payload.sessionId);
          await this.pushState();
          break;
        }
        case 'task:delete': {
          await this.timeTrackingService.completeTask(msg.payload.taskId);
          await this.taskService.deleteTask(msg.payload.taskId);
          await this.pushState();
          break;
        }
        case 'file:open': {
          const project = await this.projectService.getProjectById(msg.payload.projectId);
          if (project) {
            const baseUri = vscode.Uri.parse(project.workspaceUri);
            const targetUri = vscode.Uri.joinPath(baseUri, msg.payload.relativePath);
            await vscode.window.showTextDocument(targetUri, { preview: true });
          }
          break;
        }
        case 'ui:openSettings': {
          await vscode.commands.executeCommand('workbench.action.openSettings', 'codeflow');
          break;
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected CodeFlow error';
      this.logger.error('Failed handling webview message', err);
      this.postMessage({ type: 'error:notify', payload: { message } });
    }
  }

  private async resolveActiveProject(): Promise<Project | null> {
    if (this.selectedProjectId) {
      const selected = await this.projectService.getProjectById(this.selectedProjectId);
      if (selected) {
        return selected;
      }
    }

    const primary = detectPrimaryWorkspace();
    if (primary) {
      const ensured = await this.projectService.ensureProjectForWorkspace(primary);
      this.selectedProjectId = ensured.id;
      return ensured;
    }

    const all = await this.projectService.listProjects();
    return all[0] ?? null;
  }

  private async buildSnapshot(): Promise<CodeFlowStateSnapshot> {
    const projects = await this.projectService.listProjects();
    const currentProject = await this.resolveActiveProject();
    const tasks = currentProject ? await this.taskService.listTasks(currentProject.id) : [];
    const activeSession = await this.timeTrackingService.getActiveSession();
    const interruptedSession = await this.timeTrackingService.getInterruptedSession();
    const activeTask =
      (activeSession ? tasks.find((t) => t.id === activeSession.taskId) : null) ??
      tasks.find((t) => t.status === 'in_progress') ??
      null;

    const taskSessions: Record<string, WorkSessionWithSegments[]> = {};
    const taskFileChanges: Record<string, TaskFileChange[]> = {};
    for (const task of tasks) {
      taskSessions[task.id] = await this.timeTrackingService.getSessionsForTask(task.id);
      taskFileChanges[task.id] = await this.fileChangeRepo.findByTaskId(task.id);
    }

    return {
      currentProject,
      projects,
      tasks,
      activeTaskId: activeTask?.id ?? null,
      activeSession,
      interruptedSession,
      taskSessions,
      taskFileChanges,
      stats: this.taskService.getStats(tasks),
    };
  }

  private postMessage(message: ExtensionToWebviewMessage): void {
    void this.view?.webview.postMessage(message);
  }

  private getHtmlForWebview(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview', 'index.js'),
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview', 'index.css'),
    );
    const nonce = crypto.randomBytes(16).toString('hex');

    return `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; font-src ${webview.cspSource}; script-src 'nonce-${nonce}'; img-src ${webview.cspSource} data:;" />
  <link href="${styleUri}" rel="stylesheet" />
  <title>CodeFlow</title>
</head>
<body class="bg-cf-bg text-cf-text antialiased selection:bg-cf-accent/30">
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}
