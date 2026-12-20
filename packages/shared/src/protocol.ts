import type { CodeFlowStateSnapshot, TaskPriority, TaskStatus, UpdateTaskInput } from './types.js';

export type WebviewToExtensionMessage =
  | { type: 'webview:ready' }
  | { type: 'project:select'; payload: { projectId: string } }
  | {
      type: 'task:create';
      payload: {
        title: string;
        description?: string;
        priority: TaskPriority;
        tags?: string[];
        dueDate?: number;
      };
    }
  | {
      type: 'task:update';
      payload: { taskId: string; updates: UpdateTaskInput };
    }
  | {
      type: 'task:updateStatus';
      payload: { taskId: string; status: TaskStatus };
    }
  | { type: 'task:delete'; payload: { taskId: string } }
  | { type: 'ui:openSettings' }
  | { type: 'ui:refresh' };

export type ExtensionToWebviewMessage =
  | { type: 'state:sync'; payload: CodeFlowStateSnapshot }
  | { type: 'ui:openCreateTask' }
  | { type: 'error:notify'; payload: { message: string } };
