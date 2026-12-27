import React from 'react';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  primaryAction?: React.ReactNode;
}

export function PageHeader({ title, subtitle, primaryAction }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--pd-ink)] sm:text-3xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-[var(--pd-ink-muted)]">{subtitle}</p>
        ) : null}
      </div>
      {primaryAction ? <div className="sm:hidden">{primaryAction}</div> : null}
    </div>
  );
}
