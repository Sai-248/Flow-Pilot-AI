interface ProgressBarProps {
  value: number;
  max?: number;
  color?: 'brand' | 'success' | 'warning' | 'accent';
  showLabel?: boolean;
}

const colorClasses: Record<string, string> = {
  brand: 'bg-brand-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  accent: 'bg-accent-500',
};

export function ProgressBar({ value, max = 100, color = 'brand', showLabel }: ProgressBarProps) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="w-full">
      {showLabel && (
        <div className="mb-1 flex justify-between text-xs font-medium text-gray-500 dark:text-slate-400">
          <span>{pct}%</span>
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700">
        <div
          className={`h-full rounded-full ${colorClasses[color]} transition-all duration-500 ease-out`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
