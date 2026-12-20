import { useEffect } from 'react';
import { AlertCircle, CheckSquare, RotateCcw } from 'lucide-react';
import {
  filterTasks,
  formatDuration,
  sortTasks,
  type ExtensionToWebviewMessage,
  type Task,
  type TaskFileChange,
  type WorkSessionWithSegments,
} from '@codeflow/shared';
import { CreateTaskDialog } from './components/CreateTaskDialog';
import { Header } from './components/Header';
import { ProjectProgress } from './components/ProjectProgress';
import { TaskCard } from './components/TaskCard';
import { TaskControls } from './components/TaskControls';
import { useCodeFlowStore } from './store/useCodeFlowStore';
import { postToExtension } from './vscodeApi';

function TaskGroup({
  title,
  tasks,
  activeTaskId,
  activeSession,
  taskSessions,
  taskFileChanges,
  onEdit,
  onUpdateStatus,
  onDelete,
  onOpenFile,
}: {
  title: string;
  tasks: Task[];
  activeTaskId: string | null;
  activeSession: WorkSessionWithSegments | null;
  taskSessions: Record<string, WorkSessionWithSegments[]>;
  taskFileChanges: Record<string, TaskFileChange[]>;
  onEdit: (task: Task) => void;
  onUpdateStatus: (taskId: string, status: Task['status']) => void;
  onDelete: (taskId: string) => void;
  onOpenFile: (relativePath: string) => void;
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
            activeSession={activeSession}
            sessions={taskSessions[task.id] ?? []}
            fileChanges={taskFileChanges[task.id] ?? []}
            onEdit={onEdit}
            onUpdateStatus={onUpdateStatus}
            onDelete={onDelete}
            onOpenFile={onOpenFile}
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
    activeSession,
    interruptedSession,
    taskSessions,
    taskFileChanges,
    stats,
    isCreateDialogOpen,
    editingTask,
    statusFilter,
    sortBy,
    searchQuery,
    errorMessage,
    applySnapshot,
    setCreateDialogOpen,
    setEditingTask,
    setStatusFilter,
    setSortBy,
    setSearchQuery,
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

  const activeTask = tasks.find((t) => t.id === activeTaskId) ?? null;
  const visibleTasks = sortTasks(filterTasks(tasks, statusFilter, searchQuery), sortBy);

  const handleUpdateStatus = (taskId: string, status: Task['status']) =>
    postToExtension({ type: 'task:updateStatus', payload: { taskId, status } });

  const handleDelete = (taskId: string) =>
    postToExtension({ type: 'task:delete', payload: { taskId } });

  const handleOpenFile = (relativePath: string) => {
    if (!currentProject) return;
    postToExtension({
      type: 'file:open',
      payload: { projectId: currentProject.id, relativePath },
    });
  };

  const showForm = isCreateDialogOpen || editingTask !== null;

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

      <TaskControls
        statusFilter={statusFilter}
        sortBy={sortBy}
        searchQuery={searchQuery}
        onStatusFilterChange={setStatusFilter}
        onSortByChange={setSortBy}
        onSearchQueryChange={setSearchQuery}
      />

      {interruptedSession && (
        <div className="border-b border-cf-warning/40 bg-cf-warning/10 px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-cf-warning">
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Interrupted session detected</span>
          </div>
          <p className="mt-1 text-[11px] text-cf-text">
            Task <span className="font-semibold">{interruptedSession.task.title}</span> had an open
            session ({formatDuration(interruptedSession.session.activeDuration)}).
          </p>
          <div className="mt-2 flex gap-1.5">
            <button
              type="button"
              onClick={() =>
                postToExtension({
                  type: 'session:recoverResume',
                  payload: { sessionId: interruptedSession.session.id },
                })
              }
              className="rounded bg-cf-accent px-2.5 py-1 text-[11px] font-medium text-cf-bg hover:bg-cf-accentHover"
            >
              Resume Session
            </button>
            <button
              type="button"
              onClick={() =>
                postToExtension({
                  type: 'session:recoverDiscard',
                  payload: { sessionId: interruptedSession.session.id },
                })
              }
              className="rounded border border-cf-border px-2.5 py-1 text-[11px] text-cf-muted hover:bg-cf-elevated hover:text-cf-text"
            >
              Discard
            </button>
          </div>
        </div>
      )}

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

      {showForm && (
        <CreateTaskDialog
          key={editingTask?.id ?? 'new'}
          initialTask={editingTask}
          onClose={() => {
            setCreateDialogOpen(false);
            setEditingTask(null);
          }}
          onSubmit={(payload) => {
            if (editingTask) {
              postToExtension({
                type: 'task:update',
                payload: {
                  taskId: editingTask.id,
                  updates: {
                    title: payload.title,
                    description: payload.description ?? '',
                    priority: payload.priority,
                    tags: payload.tags,
                    dueDate: payload.dueDate,
                  },
                },
              });
            } else {
              postToExtension({
                type: 'task:create',
                payload: {
                  title: payload.title,
                  description: payload.description,
                  priority: payload.priority,
                  tags: payload.tags,
                  dueDate: payload.dueDate ?? undefined,
                },
              });
            }
          }}
        />
      )}

      <main className="flex-1 space-y-4 overflow-y-auto p-3">
        {activeTask && statusFilter === 'all' && !searchQuery && (
          <TaskGroup
            title="Active Working Task"
            tasks={[activeTask]}
            activeTaskId={activeTaskId}
            activeSession={activeSession}
            taskSessions={taskSessions}
            taskFileChanges={taskFileChanges}
            onEdit={setEditingTask}
            onUpdateStatus={handleUpdateStatus}
            onDelete={handleDelete}
            onOpenFile={handleOpenFile}
          />
        )}

        {visibleTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-cf-border bg-cf-surface/40 px-4 py-8 text-center">
            <CheckSquare className="mb-2 h-6 w-6 text-cf-muted" />
            <p className="text-xs font-medium text-cf-text">
              {tasks.length > 0
                ? 'No matching tasks'
                : currentProject
                  ? `No tasks in ${currentProject.name}`
                  : 'No workspace detected'}
            </p>
            <p className="mt-1 text-[11px] text-cf-muted">
              {tasks.length > 0
                ? 'Try clearing your search or status filter.'
                : currentProject
                  ? 'Create your first task to start tracking your progress.'
                  : 'Open a project folder in your editor to get started.'}
            </p>
            {currentProject && tasks.length === 0 && (
              <button
                type="button"
                onClick={() => setCreateDialogOpen(true)}
                className="mt-3 rounded bg-cf-accent px-3 py-1 text-xs font-medium text-cf-bg hover:bg-cf-accentHover"
              >
                + Add First Task
              </button>
            )}
          </div>
        ) : statusFilter === 'all' ? (
          <>
            {Boolean(searchQuery) && (
              <TaskGroup
                title="In Progress"
                tasks={visibleTasks.filter((t) => t.status === 'in_progress')}
                activeTaskId={activeTaskId}
                activeSession={activeSession}
                taskSessions={taskSessions}
                taskFileChanges={taskFileChanges}
                onEdit={setEditingTask}
                onUpdateStatus={handleUpdateStatus}
                onDelete={handleDelete}
                onOpenFile={handleOpenFile}
              />
            )}
            <TaskGroup
              title="Paused"
              tasks={visibleTasks.filter((t) => t.status === 'paused')}
              activeTaskId={activeTaskId}
              activeSession={activeSession}
              taskSessions={taskSessions}
              taskFileChanges={taskFileChanges}
              onEdit={setEditingTask}
              onUpdateStatus={handleUpdateStatus}
              onDelete={handleDelete}
              onOpenFile={handleOpenFile}
            />
            <TaskGroup
              title="Todo"
              tasks={visibleTasks.filter((t) => t.status === 'todo')}
              activeTaskId={activeTaskId}
              activeSession={activeSession}
              taskSessions={taskSessions}
              taskFileChanges={taskFileChanges}
              onEdit={setEditingTask}
              onUpdateStatus={handleUpdateStatus}
              onDelete={handleDelete}
              onOpenFile={handleOpenFile}
            />
            <TaskGroup
              title="Completed"
              tasks={visibleTasks.filter((t) => t.status === 'done')}
              activeTaskId={activeTaskId}
              activeSession={activeSession}
              taskSessions={taskSessions}
              taskFileChanges={taskFileChanges}
              onEdit={setEditingTask}
              onUpdateStatus={handleUpdateStatus}
              onDelete={handleDelete}
              onOpenFile={handleOpenFile}
            />
          </>
        ) : (
          <TaskGroup
            title={statusFilter.replace('_', ' ')}
            tasks={visibleTasks}
            activeTaskId={activeTaskId}
            activeSession={activeSession}
            taskSessions={taskSessions}
            taskFileChanges={taskFileChanges}
            onEdit={setEditingTask}
            onUpdateStatus={handleUpdateStatus}
            onDelete={handleDelete}
            onOpenFile={handleOpenFile}
          />
        )}
      </main>
    </div>
  );
}
