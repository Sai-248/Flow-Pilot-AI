import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, StatCard } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { TrendingUp, Calendar, CheckSquare, Clock, Activity } from 'lucide-react';
import type { Task, ProductivityLog } from '@/lib/types';
import { calculateProductivityScore, getDailyScore, getWeeklyAverage, getMonthlyAverage, last7Days } from '@/lib/utils';

export function AnalyticsPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [logs, setLogs] = useState<ProductivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!user) return;
      const [tasksRes, logsRes] = await Promise.all([
        supabase.from('tasks').select('*').eq('user_id', user.id),
        supabase.from('productivity_logs').select('*').eq('user_id', user.id).order('log_date', { ascending: true }),
      ]);
      setTasks((tasksRes.data as Task[]) ?? []);
      setLogs((logsRes.data as ProductivityLog[]) ?? []);
      setLoading(false);
    }
    load();
  }, [user]);

  if (loading) return <div className="flex h-full items-center justify-center text-gray-400">Loading analytics...</div>;

  const completed = tasks.filter((t) => t.status === 'completed').length;
  const pending = tasks.filter((t) => t.status === 'pending').length;
  const score = calculateProductivityScore(tasks);
  const dailyScore = getDailyScore(logs);
  const weeklyScore = getWeeklyAverage(logs);
  const monthlyScore = getMonthlyAverage(logs);

  const days = last7Days();
  const dayLabels = days.map((d) => new Date(d).toLocaleDateString('en-US', { weekday: 'short' }));
  const dayScores = days.map((d) => logs.find((l) => l.log_date === d)?.score ?? 0);
  const maxScore = Math.max(...dayScores, 100);

  // Bar chart dimensions
  const chartH = 200;
  const barW = 40;
  const gap = 16;
  const chartW = days.length * (barW + gap);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Score cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Daily Score" value={`${dailyScore}`} icon={Calendar} accent="brand" subtext="today" />
        <StatCard label="Weekly Average" value={`${weeklyScore}`} icon={TrendingUp} accent="accent" subtext="last 7 days" />
        <StatCard label="Monthly Average" value={`${monthlyScore}`} icon={Activity} accent="success" subtext="last 30 days" />
        <StatCard label="Current Score" value={`${score}`} icon={TrendingUp} accent="warning" subtext="based on tasks" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Weekly bar chart */}
        <Card>
          <CardHeader title="Weekly Productivity" subtitle="Score per day for the last 7 days" />
          <div className="p-5">
            <div className="overflow-x-auto">
              <svg width={chartW} height={chartH + 40} className="mx-auto">
                {/* gridlines */}
                {[0, 25, 50, 75, 100].map((g) => {
                  const y = chartH - (g / maxScore) * chartH;
                  return (
                    <g key={g}>
                      <line x1={0} y1={y} x2={chartW} y2={y} stroke="currentColor" className="text-gray-200 dark:text-slate-700" strokeWidth={1} />
                      <text x={0} y={y - 4} className="fill-gray-400 text-[10px]">{g}</text>
                    </g>
                  );
                })}
                {dayScores.map((s, i) => {
                  const h = (s / maxScore) * chartH;
                  const x = i * (barW + gap);
                  const y = chartH - h;
                  return (
                    <g key={i}>
                      <rect x={x} y={y} width={barW} height={h} rx={6} className="fill-brand-500 transition-all hover:fill-brand-600" />
                      <text x={x + barW / 2} y={y - 6} textAnchor="middle" className="fill-gray-600 text-[10px] font-medium dark:fill-slate-300">{s}</text>
                      <text x={x + barW / 2} y={chartH + 20} textAnchor="middle" className="fill-gray-400 text-[11px]">{dayLabels[i]}</text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </Card>

        {/* Task distribution */}
        <Card>
          <CardHeader title="Task Distribution" subtitle="Completed vs pending" />
          <div className="p-5">
            <div className="flex items-center justify-center py-4">
              <DonutChart completed={completed} pending={pending} />
            </div>
            <div className="mt-4 flex justify-center gap-6">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-success-500" />
                <span className="text-sm text-gray-600 dark:text-slate-300">Completed ({completed})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-warning-500" />
                <span className="text-sm text-gray-600 dark:text-slate-300">Pending ({pending})</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Priority breakdown */}
      <Card>
        <CardHeader title="Task Priority Breakdown" subtitle="By priority level" />
        <div className="space-y-4 p-5">
          {(['high', 'medium', 'low'] as const).map((p) => {
            const total = tasks.filter((t) => t.priority === p).length;
            const done = tasks.filter((t) => t.priority === p && t.status === 'completed').length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            return (
              <div key={p}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium capitalize text-gray-700 dark:text-slate-300">{p} priority</span>
                  <span className="text-gray-400">{done}/{total}</span>
                </div>
                <ProgressBar value={done} max={Math.max(total, 1)} color={p === 'high' ? 'warning' : p === 'medium' ? 'brand' : 'accent'} />
              </div>
            );
          })}
        </div>
      </Card>

      {/* Productivity log history */}
      <Card>
        <CardHeader title="Productivity Log History" subtitle="Recorded daily scores" />
        <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
          {logs.length === 0 ? (
            <p className="p-5 text-sm text-gray-400">No logs yet. Scores are recorded as you complete tasks.</p>
          ) : (
            [...logs].reverse().slice(0, 10).map((log) => (
              <div key={log.id} className="flex items-center gap-3 px-5 py-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/10 text-brand-500">
                  <Activity className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{new Date(log.log_date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                  <p className="text-xs text-gray-400">{log.tasks_completed} completed, {log.tasks_pending} pending</p>
                </div>
                <span className="text-lg font-bold text-brand-500">{log.score}</span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

function DonutChart({ completed, pending }: { completed: number; pending: number }) {
  const total = completed + pending;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const completedPct = total > 0 ? completed / total : 0;
  const completedDash = circumference * completedPct;

  return (
    <svg width={180} height={180} viewBox="0 0 180 180">
      <circle cx={90} cy={90} r={radius} fill="none" stroke="currentColor" className="text-gray-200 dark:text-slate-700" strokeWidth={20} />
      <circle
        cx={90}
        cy={90}
        r={radius}
        fill="none"
        stroke="#10b981"
        strokeWidth={20}
        strokeDasharray={`${completedDash} ${circumference}`}
        strokeDashoffset={circumference / 4}
        strokeLinecap="round"
        transform="rotate(-90 90 90)"
        className="transition-all duration-700"
      />
      <text x={90} y={85} textAnchor="middle" className="fill-gray-900 text-2xl font-bold dark:fill-white">{total}</text>
      <text x={90} y={105} textAnchor="middle" className="fill-gray-400 text-xs">total tasks</text>
    </svg>
  );
}
