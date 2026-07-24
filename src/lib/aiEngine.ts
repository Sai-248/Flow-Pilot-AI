import type { Task, Workflow } from './types';
import { calculateProductivityScore, isOverdue, isToday, workflowProgress } from './utils';

interface Context {
  tasks: Task[];
  workflows: Workflow[];
}

const greetings = [
  "I'm FlowPilot AI, your productivity copilot. Ask me to plan your day, prioritize tasks, or analyze your workflows.",
  "Hey there! I can help you prioritize work, build a daily plan, or review your progress. What's on your mind?",
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function planDay(ctx: Context): string {
  const pending = ctx.tasks.filter((t) => t.status === 'pending');
  if (pending.length === 0) {
    return "You have no pending tasks — great job staying on top of things! Consider reviewing your workflows or planning ahead for tomorrow.";
  }
  const sorted = [...pending].sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    if (order[a.priority] !== order[b.priority]) return order[a.priority] - order[b.priority];
    const ad = a.deadline ? new Date(a.deadline).getTime() : Infinity;
    const bd = b.deadline ? new Date(b.deadline).getTime() : Infinity;
    return ad - bd;
  });
  const overdue = sorted.filter(isOverdue);
  const today = sorted.filter((t) => isToday(t.deadline));

  let plan = "Here's a suggested plan for today:\n\n";
  let i = 1;
  if (overdue.length) {
    plan += "**Overdue — tackle first:**\n";
    overdue.slice(0, 3).forEach((t) => {
      plan += `${i}. ${t.title} (${t.priority} priority)\n`;
      i++;
    });
    plan += '\n';
  }
  plan += "**Focus block:**\n";
  sorted.slice(0, 5).forEach((t) => {
    plan += `${i}. ${t.title} — ${t.priority} priority${t.deadline ? `, due ${new Date(t.deadline).toLocaleDateString()}` : ''}\n`;
    i++;
  });
  if (today.length > 5) {
    plan += `\n**Due today:** ${today.length} tasks. Batch the quick ones together to clear them fast.`;
  }
  plan += "\n\n**Tip:** Work in 25-minute focus sprints with 5-minute breaks. Knock out high-priority items first while your energy is fresh.";
  return plan;
}

function prioritize(ctx: Context): string {
  const pending = ctx.tasks.filter((t) => t.status === 'pending');
  if (pending.length === 0) return "No pending tasks to prioritize. You're all caught up!";

  const high = pending.filter((t) => t.priority === 'high');
  const med = pending.filter((t) => t.priority === 'medium');
  const low = pending.filter((t) => t.priority === 'low');
  const overdue = pending.filter(isOverdue);

  let out = `You have ${pending.length} pending task${pending.length === 1 ? '' : 's'}:\n\n`;
  if (overdue.length) out += `⚠ ${overdue.length} overdue — these need immediate attention.\n\n`;
  out += `**High priority (${high.length}):** ${high.map((t) => t.title).join(', ') || 'none'}\n`;
  out += `**Medium priority (${med.length}):** ${med.map((t) => t.title).join(', ') || 'none'}\n`;
  out += `**Low priority (${low.length}):** ${low.map((t) => t.title).join(', ') || 'none'}\n\n`;
  out += "Recommended order: overdue high → high → overdue medium → medium → low. Reschedule or drop low-priority items that don't move the needle.";
  return out;
}

function analyzeWorkflows(ctx: Context): string {
  if (ctx.workflows.length === 0) return "You don't have any workflows yet. Create one from the Workflow Management page to start tracking multi-step processes.";
  let out = "Workflow status:\n\n";
  ctx.workflows.forEach((w) => {
    const pct = workflowProgress(w);
    out += `• **${w.name}** — ${pct}% complete (${w.steps_completed}/${w.steps_total} steps, ${w.status})\n`;
  });
  const stalled = ctx.workflows.filter((w) => w.status === 'active' && workflowProgress(w) < 25);
  if (stalled.length) {
    out += `\n${stalled.length} workflow${stalled.length === 1 ? '' : 's'} barely started. Consider breaking them into smaller steps or scheduling a focused session.`;
  }
  return out;
}

function scoreSummary(ctx: Context): string {
  const score = calculateProductivityScore(ctx.tasks);
  const completed = ctx.tasks.filter((t) => t.status === 'completed').length;
  const pending = ctx.tasks.filter((t) => t.status === 'pending').length;
  let out = `Your current productivity score is **${score}/100**.\n\n`;
  out += `• Completed: ${completed}\n• Pending: ${pending}\n\n`;
  if (score >= 80) out += "Excellent momentum! Keep this rhythm and consider taking on a stretch goal.";
  else if (score >= 50) out += "Solid progress. Focus on clearing high-priority pending tasks to push past 80.";
  else out += "You're early in your sprint. Pick 2-3 high-priority tasks and complete them first to build momentum.";
  return out;
}

export function generateAIResponse(message: string, ctx: Context): string {
  const msg = message.toLowerCase().trim();

  if (/^(hi|hello|hey|yo|sup|greetings)/.test(msg)) {
    return pick(greetings);
  }
  if (msg.includes('plan') || msg.includes('schedule') || msg.includes('today') || msg.includes('daily')) {
    return planDay(ctx);
  }
  if (msg.includes('priorit') || msg.includes('order') || msg.includes('important')) {
    return prioritize(ctx);
  }
  if (msg.includes('workflow') || msg.includes('process') || msg.includes('progress')) {
    return analyzeWorkflows(ctx);
  }
  if (msg.includes('score') || msg.includes('productivity') || msg.includes('how am i') || msg.includes('progress')) {
    return scoreSummary(ctx);
  }
  if (msg.includes('overdue') || msg.includes('late') || msg.includes('behind')) {
    const overdue = ctx.tasks.filter(isOverdue);
    if (overdue.length === 0) return "No overdue tasks. You're on track!";
    return `You have ${overdue.length} overdue task${overdue.length === 1 ? '' : 's'}:\n${overdue.map((t) => `• ${t.title} (${t.priority})`).join('\n')}\n\nReschedule or complete these first to reduce stress.`;
  }
  if (msg.includes('tip') || msg.includes('advice') || msg.includes('help') || msg.includes('suggest')) {
    return pick([
      "Try the 2-minute rule: if a task takes under 2 minutes, do it immediately instead of tracking it.",
      "Time-block your calendar for deep work — protect 90-minute windows with no notifications.",
      "Review your task list at the end of each day and pick the top 3 priorities for tomorrow.",
      "Group similar tasks (emails, calls, admin) into batches to reduce context-switching.",
    ]);
  }
  if (msg.includes('focus') || msg.includes('distract')) {
    return "To improve focus: silence non-essential notifications, work in 25-minute Pomodoro sprints, keep only one task visible at a time, and take a real 5-minute break between sprints. Your high-priority tasks should always come first while your energy is highest.";
  }
  return "I can help you plan your day, prioritize tasks, review workflows, check your productivity score, or give focus tips. Try asking: \"Plan my day\", \"What should I prioritize?\", or \"How's my productivity?\"";
}
