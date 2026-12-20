export type TaskStatus = 'todo' | 'in_progress' | 'paused' | 'done';

export type TaskStatusFilter = 'all' | TaskStatus;

export type TaskSortBy = 'created_desc' | 'created_asc' | 'priority_desc';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type SessionStatus = 'active' | 'paused' | 'completed' | 'interrupted';

export type SegmentType = 'active' | 'idle' | 'paused';

export type FileChangeType = 'M' | 'A' | 'D';

export interface TaskFileChange {
  id: string;
  taskId: string;
  relativePath: string;
  changeType: FileChangeType;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  workspaceUri: string;
  createdAt: number;
  updatedAt: number;
  archived: boolean;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  tags: string[];
  dueDate?: number;
  totalDuration: number; // milliseconds
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface CreateTaskInput {
  projectId: string;
  title: string;
  description?: string;
  priority?: TaskPriority;
  tags?: string[];
  dueDate?: number;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  tags?: string[];
  dueDate?: number | null;
}

export interface WorkSession {
  id: string;
  taskId: string;
  startedAt: number;
  endedAt?: number;
  duration: number;
  status: SessionStatus;
}

export interface SessionSegment {
  id: string;
  sessionId: string;
  startedAt: number;
  endedAt?: number;
  segmentType: SegmentType;
}

export interface WorkSessionWithSegments extends WorkSession {
  segments: SessionSegment[];
  activeDuration: number;
  pausedDuration: number;
  idleDuration: number;
}

export interface InterruptedSessionInfo {
  session: WorkSessionWithSegments;
  task: Task;
}

export interface ProjectStats {
  totalTasks: number;
  todoTasks: number;
  inProgressTasks: number;
  pausedTasks: number;
  doneTasks: number;
  completionPercentage: number;
  totalTrackedMs: number;
}

export interface CodeFlowStateSnapshot {
  currentProject: Project | null;
  projects: Project[];
  tasks: Task[];
  activeTaskId: string | null;
  activeSession: WorkSessionWithSegments | null;
  interruptedSession: InterruptedSessionInfo | null;
  taskSessions: Record<string, WorkSessionWithSegments[]>;
  taskFileChanges: Record<string, TaskFileChange[]>;
  stats: ProjectStats;
}
