import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbsProps {
  workspaceLabel: string;
  workspaceTo: string;
  sectionLabel: string;
}

export function Breadcrumbs({
  workspaceLabel,
  workspaceTo,
  sectionLabel,
}: BreadcrumbsProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex min-w-0 items-center gap-1.5 text-xs text-[var(--pd-ink-muted)]"
    >
      <Link
        to={workspaceTo}
        className="hidden truncate rounded hover:text-[var(--pd-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] sm:inline"
      >
        {workspaceLabel}
      </Link>
      <ChevronRight
        aria-hidden="true"
        className="hidden h-3.5 w-3.5 shrink-0 text-[var(--pd-ink-subtle)] sm:inline"
      />
      <span className="truncate font-semibold text-[var(--pd-ink)]" aria-current="page">
        {sectionLabel}
      </span>
    </nav>
  );
}
