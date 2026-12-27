import React from 'react';
import { AlertCircle, CheckCircle2, Info, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button, Card, cn } from '../ui';

export function DashboardContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className={cn('mx-auto max-w-6xl', className)}>{children}</div>
    </main>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  className?: string;
}) {
  return (
    <Card className={cn('p-4 sm:p-5', className)}>
      <p className="text-xs font-medium text-[var(--pd-ink-muted)]">{label}</p>
      <p className="mt-2 font-mono text-xl font-bold text-[var(--pd-ink)] tabular-nums sm:text-2xl">
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-[11px] text-[var(--pd-ink-subtle)]">{hint}</p>
      ) : null}
    </Card>
  );
}

export function WorkspaceAlert({
  variant = 'info',
  message,
  onRetry,
  className,
}: {
  variant?: 'success' | 'error' | 'warning' | 'info';
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  const styles = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    error: 'border-red-200 bg-red-50 text-red-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    info: 'border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink)]',
  };

  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'error'
        ? AlertCircle
        : variant === 'warning'
          ? ShieldAlert
          : Info;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
        styles[variant],
        className
      )}
    >
      <span className="flex min-w-0 items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </span>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry</span>
        </Button>
      ) : null}
    </div>
  );
}

export function WorkspaceSkeleton({
  rows = 3,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      aria-label="Loading workspace content"
      className={cn('space-y-4', className)}
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border border-[var(--pd-border)] bg-[var(--pd-surface)]"
          />
        ))}
      </div>
      <Card className="space-y-3 p-5">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-14 animate-pulse rounded-lg bg-[var(--pd-surface-muted)]"
          />
        ))}
      </Card>
    </div>
  );
}
