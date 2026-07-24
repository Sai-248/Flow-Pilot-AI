interface BadgeProps {
  children: React.ReactNode;
  color?: 'high' | 'medium' | 'low' | 'active' | 'paused' | 'completed' | 'pending' | 'neutral';
}

const colors: Record<string, string> = {
  high: 'bg-error-500/10 text-error-600 dark:text-error-400 ring-error-500/20',
  medium: 'bg-warning-500/10 text-warning-600 dark:text-warning-400 ring-warning-500/20',
  low: 'bg-brand-500/10 text-brand-600 dark:text-brand-400 ring-brand-500/20',
  active: 'bg-success-500/10 text-success-600 dark:text-success-400 ring-success-500/20',
  paused: 'bg-warning-500/10 text-warning-600 dark:text-warning-400 ring-warning-500/20',
  completed: 'bg-success-500/10 text-success-600 dark:text-success-400 ring-success-500/20',
  pending: 'bg-gray-400/10 text-gray-600 dark:text-slate-300 ring-gray-400/20',
  neutral: 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300',
};

export function Badge({ children, color = 'neutral' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${colors[color]}`}>
      {children}
    </span>
  );
}
