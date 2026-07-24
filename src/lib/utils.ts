import type { Task, Workflow, ProductivityLog } from './types';

export function calculateProductivityScore(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const base = (completed / tasks.length) * 100;

  const priorityWeights: Record<string, number> = { high: 1.5, medium: 1, low: 0.6 };
  const totalWeight = tasks.reduce((sum, t) => sum + (priorityWeights[t.priority] ?? 1), 0);
  const completedWeight = tasks
    .filter((t) => t.status === 'completed')
    .reduce((sum, t) => sum + (priorityWeights[t.priority] ?? 1), 0);
  const weighted = totalWeight === 0 ? 0 : (completedWeight / totalWeight) * 100;

  return Math.round(base * 0.4 + weighted * 0.6);
}

export function workflowProgress(wf: Workflow): number {
  if (wf.steps_total === 0) return 0;
  return Math.min(100, Math.round((wf.steps_completed / wf.steps_total) * 100));
}

export function isOverdue(task: Task): boolean {
  if (!task.deadline || task.status === 'completed') return false;
  return new Date(task.deadline).getTime() < Date.now();
}

export function isToday(dateStr: string | null): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const today = new Date();
  return (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  );
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'No deadline';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export function getDailyScore(logs: ProductivityLog[]): number {
  const today = new Date().toISOString().split('T')[0];
  const log = logs.find((l) => l.log_date === today);
  return log?.score ?? 0;
}

export function getWeeklyAverage(logs: ProductivityLog[]): number {
  const now = Date.now();
  const week = logs.filter((l) => now - new Date(l.log_date).getTime() <= 7 * 86400000);
  if (week.length === 0) return 0;
  return Math.round(week.reduce((s, l) => s + l.score, 0) / week.length);
}

export function getMonthlyAverage(logs: ProductivityLog[]): number {
  const now = Date.now();
  const month = logs.filter((l) => now - new Date(l.log_date).getTime() <= 30 * 86400000);
  if (month.length === 0) return 0;
  return Math.round(month.reduce((s, l) => s + l.score, 0) / month.length);
}

export function last7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
}
