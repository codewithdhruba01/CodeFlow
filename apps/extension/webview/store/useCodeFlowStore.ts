import { create } from 'zustand';
import type {
  CodeFlowStateSnapshot,
  InterruptedSessionInfo,
  Project,
  ProjectStats,
  Task,
  TaskFileChange,
  TaskSortBy,
  TaskStatusFilter,
  WorkSessionWithSegments,
} from '@codeflow/shared';

interface CodeFlowStore {
  currentProject: Project | null;
  projects: Project[];
  tasks: Task[];
  activeTaskId: string | null;
  activeSession: WorkSessionWithSegments | null;
  interruptedSession: InterruptedSessionInfo | null;
  taskSessions: Record<string, WorkSessionWithSegments[]>;
  taskFileChanges: Record<string, TaskFileChange[]>;
  stats: ProjectStats;
  isCreateDialogOpen: boolean;
  editingTask: Task | null;
  statusFilter: TaskStatusFilter;
  sortBy: TaskSortBy;
  searchQuery: string;
  errorMessage: string | null;
  applySnapshot: (snapshot: CodeFlowStateSnapshot) => void;
  setCreateDialogOpen: (open: boolean) => void;
  setEditingTask: (task: Task | null) => void;
  setStatusFilter: (filter: TaskStatusFilter) => void;
  setSortBy: (sortBy: TaskSortBy) => void;
  setSearchQuery: (query: string) => void;
  setErrorMessage: (msg: string | null) => void;
}

const EMPTY_STATS: ProjectStats = {
  totalTasks: 0,
  todoTasks: 0,
  inProgressTasks: 0,
  pausedTasks: 0,
  doneTasks: 0,
  completionPercentage: 0,
  totalTrackedMs: 0,
};

export const useCodeFlowStore = create<CodeFlowStore>((set) => ({
  currentProject: null,
  projects: [],
  tasks: [],
  activeTaskId: null,
  activeSession: null,
  interruptedSession: null,
  taskSessions: {},
  taskFileChanges: {},
  stats: EMPTY_STATS,
  isCreateDialogOpen: false,
  editingTask: null,
  statusFilter: 'all',
  sortBy: 'created_desc',
  searchQuery: '',
  errorMessage: null,
  applySnapshot: (snapshot) =>
    set({
      currentProject: snapshot.currentProject,
      projects: snapshot.projects,
      tasks: snapshot.tasks,
      activeTaskId: snapshot.activeTaskId,
      activeSession: snapshot.activeSession,
      interruptedSession: snapshot.interruptedSession,
      taskSessions: snapshot.taskSessions,
      taskFileChanges: snapshot.taskFileChanges,
      stats: snapshot.stats,
      errorMessage: null,
    }),
  setCreateDialogOpen: (open) => set({ isCreateDialogOpen: open, editingTask: null }),
  setEditingTask: (task) => set({ editingTask: task, isCreateDialogOpen: false }),
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setSortBy: (sortBy) => set({ sortBy }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setErrorMessage: (msg) => set({ errorMessage: msg }),
}));
