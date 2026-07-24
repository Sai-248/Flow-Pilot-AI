export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'completed';

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: string | null;
  category: string;
  created_at: string;
  updated_at: string;
}

export type WorkflowStatus = 'active' | 'paused' | 'completed';

export interface Workflow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  steps_total: number;
  steps_completed: number;
  status: WorkflowStatus;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface ProductivityLog {
  id: string;
  user_id: string;
  log_date: string;
  score: number;
  tasks_completed: number;
  tasks_pending: number;
  notes: string;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string;
  bio: string;
  job_title: string;
  theme_preference: 'light' | 'dark';
  created_at: string;
  updated_at: string;
}
