import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Plus, Search, Pencil, Trash2, Check, Clock, Calendar } from 'lucide-react';
import type { Task, TaskPriority, TaskStatus } from '@/lib/types';
import { formatDate, isOverdue } from '@/lib/utils';

const priorityColor: Record<TaskPriority, 'high' | 'medium' | 'low'> = {
  high: 'high',
  medium: 'medium',
  low: 'low',
};

export function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  // form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [deadline, setDeadline] = useState('');
  const [category, setCategory] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadTasks();
  }, [user]);

  async function loadTasks() {
    if (!user) return;
    const { data } = await supabase.from('tasks').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setTasks((data as Task[]) ?? []);
    setLoading(false);
  }

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setPriority('medium');
    setDeadline('');
    setCategory('');
    setModalOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setTitle(task.title);
    setDescription(task.description);
    setPriority(task.priority);
    setDeadline(task.deadline ? task.deadline.split('T')[0] : '');
    setCategory(task.category);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    setSaving(true);
    const payload = {
      title,
      description,
      priority,
      deadline: deadline ? new Date(deadline).toISOString() : null,
      category,
    };
    if (editing) {
      const { data } = await supabase.from('tasks').update(payload).eq('id', editing.id).select('*').maybeSingle();
      if (data) setTasks((prev) => prev.map((t) => (t.id === editing.id ? data as Task : t)));
    } else {
      const { data } = await supabase.from('tasks').insert(payload).select('*').maybeSingle();
      if (data) setTasks((prev) => [data as Task, ...prev]);
    }
    setSaving(false);
    setModalOpen(false);
  };

  const toggleComplete = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'completed' ? 'pending' : 'completed';
    const { data } = await supabase.from('tasks').update({ status: newStatus }).eq('id', task.id).select('*').maybeSingle();
    if (data) setTasks((prev) => prev.map((t) => (t.id === task.id ? data as Task : t)));
  };

  const handleDelete = async (task: Task) => {
    await supabase.from('tasks').delete().eq('id', task.id);
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
  };

  const filtered = tasks.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  if (loading) return <div className="flex h-full items-center justify-center text-gray-400">Loading tasks...</div>;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TaskStatus)}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      {/* Task list */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-gray-400">No tasks found. Create one to get started!</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((task) => (
            <Card key={task.id} className="group p-4 transition-all hover:shadow-md">
              <div className="flex items-start gap-3">
                <button
                  onClick={() => toggleComplete(task)}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                    task.status === 'completed'
                      ? 'border-success-500 bg-success-500 text-white'
                      : 'border-gray-300 hover:border-brand-500 dark:border-slate-600'
                  }`}
                >
                  {task.status === 'completed' && <Check className="h-4 w-4" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className={`font-medium ${task.status === 'completed' ? 'text-gray-400 line-through dark:text-slate-500' : 'text-gray-900 dark:text-white'}`}>
                      {task.title}
                    </h3>
                    <Badge color={priorityColor[task.priority]}>{task.priority}</Badge>
                    {task.status === 'completed' && <Badge color="completed">done</Badge>}
                    {isOverdue(task) && <Badge color="high">overdue</Badge>}
                  </div>
                  {task.description && <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{task.description}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-400 dark:text-slate-500">
                    {task.deadline && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(task.deadline)}
                      </span>
                    )}
                    {task.category && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{task.category}</span>}
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button onClick={() => openEdit(task)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-slate-700">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDelete(task)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-error-500 dark:hover:bg-slate-700">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Task' : 'Create Task'}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" />
          <Textarea label="Description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add details..." />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
            <Input label="Deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <Input label="Category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Work, Personal" />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving || !title.trim()}>{saving ? 'Saving...' : editing ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
