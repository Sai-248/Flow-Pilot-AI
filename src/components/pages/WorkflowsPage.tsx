import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Plus, Pencil, Trash2, Workflow as WorkflowIcon, TrendingUp, Minus, CheckCircle2 } from 'lucide-react';
import type { Workflow, WorkflowStatus } from '@/lib/types';
import { workflowProgress } from '@/lib/utils';

const statusColor: Record<WorkflowStatus, 'active' | 'paused' | 'completed'> = {
  active: 'active',
  paused: 'paused',
  completed: 'completed',
};

export function WorkflowsPage() {
  const { user } = useAuth();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Workflow | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [stepsTotal, setStepsTotal] = useState(5);
  const [stepsCompleted, setStepsCompleted] = useState(0);
  const [status, setStatus] = useState<WorkflowStatus>('active');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadWorkflows();
  }, [user]);

  async function loadWorkflows() {
    if (!user) return;
    const { data } = await supabase.from('workflows').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setWorkflows((data as Workflow[]) ?? []);
    setLoading(false);
  }

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setStepsTotal(5);
    setStepsCompleted(0);
    setStatus('active');
    setModalOpen(true);
  };

  const openEdit = (wf: Workflow) => {
    setEditing(wf);
    setName(wf.name);
    setDescription(wf.description);
    setStepsTotal(wf.steps_total);
    setStepsCompleted(wf.steps_completed);
    setStatus(wf.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    setSaving(true);
    const clampedCompleted = Math.min(stepsCompleted, stepsTotal);
    const finalStatus: WorkflowStatus = clampedCompleted >= stepsTotal && stepsTotal > 0 ? 'completed' : status;
    const payload = {
      name,
      description,
      steps_total: stepsTotal,
      steps_completed: clampedCompleted,
      status: finalStatus,
    };
    if (editing) {
      const { data } = await supabase.from('workflows').update(payload).eq('id', editing.id).select('*').maybeSingle();
      if (data) setWorkflows((prev) => prev.map((w) => (w.id === editing.id ? data as Workflow : w)));
    } else {
      const { data } = await supabase.from('workflows').insert(payload).select('*').maybeSingle();
      if (data) setWorkflows((prev) => [data as Workflow, ...prev]);
    }
    setSaving(false);
    setModalOpen(false);
  };

  const handleDelete = async (wf: Workflow) => {
    await supabase.from('workflows').delete().eq('id', wf.id);
    setWorkflows((prev) => prev.filter((w) => w.id !== wf.id));
  };

  const adjustStep = async (wf: Workflow, delta: number) => {
    const newCompleted = Math.max(0, Math.min(wf.steps_completed + delta, wf.steps_total));
    const newStatus: WorkflowStatus = newCompleted >= wf.steps_total && wf.steps_total > 0 ? 'completed' : wf.status === 'completed' ? 'active' : wf.status;
    const { data } = await supabase.from('workflows').update({ steps_completed: newCompleted, status: newStatus }).eq('id', wf.id).select('*').maybeSingle();
    if (data) setWorkflows((prev) => prev.map((w) => (w.id === wf.id ? data as Workflow : w)));
  };

  if (loading) return <div className="flex h-full items-center justify-center text-gray-400">Loading workflows...</div>;

  // Analytics
  const totalSteps = workflows.reduce((s, w) => s + w.steps_total, 0);
  const completedSteps = workflows.reduce((s, w) => s + w.steps_completed, 0);
  const activeCount = workflows.filter((w) => w.status === 'active').length;
  const completedCount = workflows.filter((w) => w.status === 'completed').length;
  const avgProgress = workflows.length > 0 ? Math.round(workflows.reduce((s, w) => s + workflowProgress(w), 0) / workflows.length) : 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Analytics bar */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500"><WorkflowIcon className="h-5 w-5" /></div>
            <div><p className="text-xs text-gray-500 dark:text-slate-400">Total Workflows</p><p className="text-xl font-bold text-gray-900 dark:text-white">{workflows.length}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-500/10 text-success-500"><CheckCircle2 className="h-5 w-5" /></div>
            <div><p className="text-xs text-gray-500 dark:text-slate-400">Completed</p><p className="text-xl font-bold text-gray-900 dark:text-white">{completedCount}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-500/10 text-warning-500"><TrendingUp className="h-5 w-5" /></div>
            <div><p className="text-xs text-gray-500 dark:text-slate-400">Avg Progress</p><p className="text-xl font-bold text-gray-900 dark:text-white">{avgProgress}%</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10 text-accent-500"><TrendingUp className="h-5 w-5" /></div>
            <div><p className="text-xs text-gray-500 dark:text-slate-400">Steps Done</p><p className="text-xl font-bold text-gray-900 dark:text-white">{completedSteps}/{totalSteps}</p></div>
          </div>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Your Workflows</h2>
        <Button onClick={openCreate}><Plus className="h-4 w-4" />Create Workflow</Button>
      </div>

      {workflows.length === 0 ? (
        <Card className="p-12 text-center">
          <WorkflowIcon className="mx-auto mb-3 h-12 w-12 text-gray-300 dark:text-slate-600" />
          <p className="text-gray-400">No workflows yet. Create one to track multi-step processes.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {workflows.map((wf) => (
            <Card key={wf.id} className="group p-5 transition-all hover:shadow-md">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{wf.name}</h3>
                    <Badge color={statusColor[wf.status]}>{wf.status}</Badge>
                  </div>
                  {wf.description && <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{wf.description}</p>}
                </div>
                <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button onClick={() => openEdit(wf)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-slate-700"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => handleDelete(wf)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-error-500 dark:hover:bg-slate-700"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-slate-400">{wf.steps_completed} / {wf.steps_total} steps</span>
                  <span className="font-medium text-gray-700 dark:text-slate-300">{workflowProgress(wf)}%</span>
                </div>
                <ProgressBar value={wf.steps_completed} max={wf.steps_total} color={workflowProgress(wf) >= 75 ? 'success' : workflowProgress(wf) >= 40 ? 'brand' : 'warning'} />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => adjustStep(wf, -1)} disabled={wf.steps_completed === 0}><Minus className="h-3.5 w-3.5" /></Button>
                <Button size="sm" variant="outline" onClick={() => adjustStep(wf, 1)} disabled={wf.steps_completed >= wf.steps_total}><Plus className="h-3.5 w-3.5" />Step</Button>
                <span className="ml-auto text-xs text-gray-400">Created {new Date(wf.created_at).toLocaleDateString()}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Workflow' : 'Create Workflow'}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Product Launch" />
          <Textarea label="Description" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this workflow for?" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Total Steps" type="number" min={1} value={stepsTotal} onChange={(e) => setStepsTotal(Math.max(1, parseInt(e.target.value) || 1))} />
            <Input label="Completed Steps" type="number" min={0} value={stepsCompleted} onChange={(e) => setStepsCompleted(Math.max(0, parseInt(e.target.value) || 0))} />
          </div>
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as WorkflowStatus)}>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving || !name.trim()}>{saving ? 'Saving...' : editing ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
