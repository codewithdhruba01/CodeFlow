import { useEffect } from 'react';
import { AlertCircle, CheckSquare } from 'lucide-react';
import type { ExtensionToWebviewMessage, Task } from '@codeflow/shared';
import { CreateTaskDialog } from './components/CreateTaskDialog';
import { Header } from './components/Header';
import { ProjectProgress } from './components/ProjectProgress';
import { TaskCard } from './components/TaskCard';
import { useCodeFlowStore } from './store/useCodeFlowStore';
import { postToExtension } from './vscodeApi';

function TaskGroup({
  title,
  tasks,
  activeTaskId,
  onUpdateStatus,
  onDelete,
}: {
  title: string;
  tasks: Task[];
  activeTaskId: string | null;
  onUpdateStatus: (taskId: string, status: Task['status']) => void;
  onDelete: (taskId: string) => void;
}) {
  if (tasks.length === 0) {
    return null;
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-cf-muted">
          {title}
        </h2>
        <span className="font-mono text-[11px] text-cf-muted">{tasks.length}</span>
      </div>
      <div className="space-y-2">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            isActive={task.id === activeTaskId}
            onUpdateStatus={onUpdateStatus}
            onDelete={onDelete}
          />
        ))}
      </div>
    </section>
  );
}

export function App() {
  const {
    currentProject,
    projects,
    tasks,
    activeTaskId,
    stats,
    isCreateDialogOpen,
    errorMessage,
    applySnapshot,
    setCreateDialogOpen,
    setErrorMessage,
  } = useCodeFlowStore();

  useEffect(() => {
    const handleMessage = (event: MessageEvent<ExtensionToWebviewMessage>) => {
      const msg = event.data;
      switch (msg.type) {
        case 'state:sync':
          applySnapshot(msg.payload);
          break;
        case 'ui:openCreateTask':
          setCreateDialogOpen(true);
          break;
        case 'error:notify':
          setErrorMessage(msg.payload.message);
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    postToExtension({ type: 'webview:ready' });

    return () => window.removeEventListener('message', handleMessage);
  }, [applySnapshot, setCreateDialogOpen, setErrorMessage]);

  const inProgressTasks = tasks.filter((t) => t.status === 'in_progress' || t.status === 'paused');
  const todoTasks = tasks.filter((t) => t.status === 'todo');
  const doneTasks = tasks.filter((t) => t.status === 'done');

  return (
    <div className="flex h-full flex-col bg-cf-bg text-cf-text">
      <Header
        currentProject={currentProject}
        projects={projects}
        onSelectProject={(projectId) =>
          postToExtension({ type: 'project:select', payload: { projectId } })
        }
        onOpenCreate={() => setCreateDialogOpen(true)}
        onRefresh={() => postToExtension({ type: 'ui:refresh' })}
        onOpenSettings={() => postToExtension({ type: 'ui:openSettings' })}
      />

      <ProjectProgress stats={stats} />

      {errorMessage && (
        <div className="flex items-center gap-2 border-b border-cf-danger/30 bg-cf-danger/10 px-3 py-2 text-xs text-cf-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-[11px] underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {isCreateDialogOpen && (
        <CreateTaskDialog
          onClose={() => setCreateDialogOpen(false)}
          onSubmit={(payload) => postToExtension({ type: 'task:create', payload })}
        />
      )}

      <main className="flex-1 space-y-4 overflow-y-auto p-3">
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-cf-border bg-cf-surface/40 px-4 py-8 text-center">
            <CheckSquare className="mb-2 h-6 w-6 text-cf-muted" />
            <p className="text-xs font-medium text-cf-text">
              {currentProject ? `No tasks in ${currentProject.name}` : 'No workspace detected'}
            </p>
            <p className="mt-1 text-[11px] text-cf-muted">
              {currentProject
                ? 'Create your first task to start tracking your progress.'
                : 'Open a project folder in your editor to get started.'}
            </p>
            {currentProject && (
              <button
                type="button"
                onClick={() => setCreateDialogOpen(true)}
                className="mt-3 rounded bg-cf-accent px-3 py-1 text-xs font-medium text-cf-bg hover:bg-cf-accentHover"
              >
                + Add First Task
              </button>
            )}
          </div>
        ) : (
          <>
            <TaskGroup
              title="In Progress"
              tasks={inProgressTasks}
              activeTaskId={activeTaskId}
              onUpdateStatus={(taskId, status) =>
                postToExtension({ type: 'task:updateStatus', payload: { taskId, status } })
              }
              onDelete={(taskId) => postToExtension({ type: 'task:delete', payload: { taskId } })}
            />
            <TaskGroup
              title="Todo"
              tasks={todoTasks}
              activeTaskId={activeTaskId}
              onUpdateStatus={(taskId, status) =>
                postToExtension({ type: 'task:updateStatus', payload: { taskId, status } })
              }
              onDelete={(taskId) => postToExtension({ type: 'task:delete', payload: { taskId } })}
            />
            <TaskGroup
              title="Completed"
              tasks={doneTasks}
              activeTaskId={activeTaskId}
              onUpdateStatus={(taskId, status) =>
                postToExtension({ type: 'task:updateStatus', payload: { taskId, status } })
              }
              onDelete={(taskId) => postToExtension({ type: 'task:delete', payload: { taskId } })}
            />
          </>
        )}
      </main>
    </div>
  );
}
