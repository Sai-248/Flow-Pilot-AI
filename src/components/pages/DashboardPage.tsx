import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { StatCard, Card, CardHeader } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { CheckSquare, Clock, ListTodo, TrendingUp, Sparkles, Activity, AlertCircle } from 'lucide-react';
import type { Task, Workflow, ProductivityLog } from '@/lib/types';
import { calculateProductivityScore, isOverdue, isToday, timeAgo, workflowProgress } from '@/lib/utils';
import { generateAIResponse } from '@/lib/aiEngine';

export function DashboardPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [logs, setLogs] = useState<ProductivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!user) return;
      const [tasksRes, wfRes, logsRes] = await Promise.all([
        supabase.from('tasks').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('workflows').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('productivity_logs').select('*').eq('user_id', user.id).order('log_date', { ascending: false }),
      ]);
      setTasks((tasksRes.data as Task[]) ?? []);
      setWorkflows((wfRes.data as Workflow[]) ?? []);
      setLogs((logsRes.data as ProductivityLog[]) ?? []);
      setLoading(false);
    }
    load();
  }, [user]);

  if (loading) {
    return <div className="flex h-full items-center justify-center text-gray-400">Loading your dashboard...</div>;
  }

  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const pending = tasks.filter((t) => t.status === 'pending').length;
  const score = calculateProductivityScore(tasks);
  const overdue = tasks.filter(isOverdue);
  const todayTasks = tasks.filter((t) => isToday(t.deadline));
  const todayCompleted = tasks.filter((t) => t.status === 'completed' && isToday(t.updated_at));

  const aiSuggestion = generateAIResponse('plan my day', { tasks, workflows });

  const recentActivities = tasks.slice(0, 6).map((t) => ({
    id: t.id,
    text: t.status === 'completed' ? `Completed "${t.title}"` : `Created "${t.title}"`,
    time: t.updated_at,
    type: t.status,
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 to-accent-600 p-6 text-white shadow-lg">
        <div className="relative z-10">
          <h2 className="text-2xl font-bold">Welcome back!</h2>
          <p className="mt-1 text-brand-50">Here's your productivity snapshot for today.</p>
        </div>
        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-12 right-12 h-32 w-32 rounded-full bg-white/5" />
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Tasks" value={total} icon={ListTodo} accent="brand" />
        <StatCard label="Completed" value={completed} icon={CheckSquare} accent="success" subtext={`${total > 0 ? Math.round((completed / total) * 100) : 0}% done`} />
        <StatCard label="Pending" value={pending} icon={Clock} accent="warning" subtext={`${overdue.length} overdue`} />
        <StatCard label="Productivity Score" value={`${score}/100`} icon={TrendingUp} accent="accent" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Today's progress */}
        <Card className="lg:col-span-2">
          <CardHeader title="Today's Progress" subtitle="Your tasks due today and completion rate" />
          <div className="p-5">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-slate-400">Tasks due today</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{todayTasks.length}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-slate-400">Completed today</p>
                <p className="text-3xl font-bold text-success-500">{todayCompleted.length}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-slate-400">Completion rate</p>
                <p className="text-3xl font-bold text-brand-500">
                  {todayTasks.length > 0 ? Math.round((todayCompleted.length / todayTasks.length) * 100) : 0}%
                </p>
              </div>
            </div>
            <ProgressBar value={todayCompleted.length} max={Math.max(todayTasks.length, 1)} color="brand" showLabel />

            {overdue.length > 0 && (
              <div className="mt-5 flex items-start gap-3 rounded-xl bg-error-500/10 p-4">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-error-500" />
                <div>
                  <p className="text-sm font-medium text-error-600 dark:text-error-400">
                    {overdue.length} overdue task{overdue.length === 1 ? '' : 's'}
                  </p>
                  <p className="mt-0.5 text-xs text-error-500/80">
                    {overdue.slice(0, 3).map((t) => t.title).join(', ')}{overdue.length > 3 ? '...' : ''}
                  </p>
                </div>
              </div>
            )}

            {/* Workflow progress */}
            <div className="mt-6">
              <h4 className="mb-3 text-sm font-semibold text-gray-700 dark:text-slate-300">Active Workflows</h4>
              {workflows.length === 0 ? (
                <p className="text-sm text-gray-400">No workflows yet. Create one to track multi-step processes.</p>
              ) : (
                <div className="space-y-3">
                  {workflows.slice(0, 3).map((wf) => (
                    <div key={wf.id}>
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700 dark:text-slate-300">{wf.name}</span>
                        <span className="text-xs text-gray-400">{workflowProgress(wf)}%</span>
                      </div>
                      <ProgressBar value={wf.steps_completed} max={wf.steps_total} color={workflowProgress(wf) >= 75 ? 'success' : 'brand'} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* AI suggestion */}
        <Card>
          <CardHeader title="AI Productivity Suggestions" subtitle="Personalized for you" />
          <div className="p-5">
            <div className="flex items-start gap-3 rounded-xl bg-brand-500/5 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-500">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div className="text-sm text-gray-700 dark:text-slate-300">
                {aiSuggestion.split('\n').map((line, i) => (
                  <p key={i} className={line.startsWith('**') ? 'font-semibold text-gray-900 dark:text-white' : 'mb-1'}>{line.replace(/\*\*/g, '')}</p>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent activity */}
      <Card>
        <CardHeader title="Recent Activities" subtitle="Your latest task updates" />
        <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
          {recentActivities.length === 0 ? (
            <p className="p-5 text-sm text-gray-400">No recent activity. Start by creating a task!</p>
          ) : (
            recentActivities.map((act) => (
              <div key={act.id} className="flex items-center gap-3 px-5 py-3">
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${act.type === 'completed' ? 'bg-success-500/10 text-success-500' : 'bg-brand-500/10 text-brand-500'}`}>
                  <Activity className="h-4 w-4" />
                </div>
                <p className="flex-1 text-sm text-gray-700 dark:text-slate-300">{act.text}</p>
                <Badge color={act.type === 'completed' ? 'completed' : 'pending'}>{act.type}</Badge>
                <span className="text-xs text-gray-400">{timeAgo(act.time)}</span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
