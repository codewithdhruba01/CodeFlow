import { create } from 'zustand';
import type { CodeFlowStateSnapshot, Project, ProjectStats, Task } from '@codeflow/shared';

interface CodeFlowStore {
  currentProject: Project | null;
  projects: Project[];
  tasks: Task[];
  activeTaskId: string | null;
  stats: ProjectStats;
  isCreateDialogOpen: boolean;
  errorMessage: string | null;
  applySnapshot: (snapshot: CodeFlowStateSnapshot) => void;
  setCreateDialogOpen: (open: boolean) => void;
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
  stats: EMPTY_STATS,
  isCreateDialogOpen: false,
  errorMessage: null,
  applySnapshot: (snapshot) =>
    set({
      currentProject: snapshot.currentProject,
      projects: snapshot.projects,
      tasks: snapshot.tasks,
      activeTaskId: snapshot.activeTaskId,
      stats: snapshot.stats,
      errorMessage: null,
    }),
  setCreateDialogOpen: (open) => set({ isCreateDialogOpen: open }),
  setErrorMessage: (msg) => set({ errorMessage: msg }),
}));
