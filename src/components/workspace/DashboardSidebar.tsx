import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Compass } from 'lucide-react';
import type { UserRole } from '../../lib/routes';
import { ProDriversLogo } from '../ProDriversLogo';
import { cn } from '../ui';
import { getMarketplaceLinks, type DashboardNavItem } from './navigation';

export interface WorkspaceNavListProps {
  workspaceLabel: string;
  navItems: DashboardNavItem[];
  activeNav: string;
  onNavChange?: (id: string) => void;
  role?: UserRole;
  showOnboardingGuide?: boolean;
  onItemSelect?: () => void;
}

export function WorkspaceNavList({
  workspaceLabel,
  navItems,
  activeNav,
  onNavChange,
  role,
  showOnboardingGuide = false,
  onItemSelect,
}: WorkspaceNavListProps) {
  const { pathname } = useLocation();
  const marketplaceLinks = getMarketplaceLinks(role);
  const secondaryLinkClasses =
    'flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--pd-ink-muted)] transition-colors hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)]';

  return (
    <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
      <div className="space-y-6">
        <div>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pd-ink-subtle)]">
            {workspaceLabel}
          </p>
          <nav className="mt-2 space-y-1" aria-label="Workspace navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              const classes = cn(
                'flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] lg:min-h-[42px]',
                isActive
                  ? 'bg-[var(--pd-primary-soft)] font-semibold text-[var(--pd-primary)]'
                  : 'font-medium text-[var(--pd-ink-muted)] hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)]'
              );

              const content = (
                <>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && Number(item.badge) > 0 ? (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
                        isActive
                          ? 'bg-[var(--pd-surface)] text-[var(--pd-primary)]'
                          : 'bg-[var(--pd-surface-muted)] text-[var(--pd-ink-muted)]'
                      )}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </>
              );

              if (item.to) {
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onItemSelect?.()}
                    className={classes}
                  >
                    {content}
                  </Link>
                );
              }

              if (item.isStatic || !onNavChange) {
                return (
                  <div
                    key={item.id}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(classes, 'cursor-default')}
                  >
                    {content}
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    onNavChange(item.id);
                    onItemSelect?.();
                  }}
                  className={cn(classes, 'cursor-pointer text-left')}
                >
                  {content}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[var(--pd-border)] pt-4">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--pd-ink-subtle)]">
            Marketplace
          </p>
          <div className="mt-2 space-y-1">
            {marketplaceLinks.map((link) => {
              const Icon = link.icon;
              const linkActive =
                link.to === '/'
                  ? pathname === '/'
                  : pathname === link.to || pathname.startsWith(`${link.to}/`);
              return (
                <Link
                  key={link.id}
                  to={link.to}
                  aria-current={linkActive ? 'page' : undefined}
                  onClick={() => onItemSelect?.()}
                  className={cn(
                    secondaryLinkClasses,
                    linkActive &&
                      'bg-[var(--pd-primary-soft)] font-semibold text-[var(--pd-primary)] hover:bg-[var(--pd-primary-soft)] hover:text-[var(--pd-primary)]'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
            {showOnboardingGuide ? (
              <Link
                to="/onboarding"
                onClick={() => onItemSelect?.()}
                className={secondaryLinkClasses}
              >
                <Compass className="h-4 w-4 shrink-0 text-[var(--pd-primary)]" />
                <span>Onboarding Guide</span>
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardSidebar(props: WorkspaceNavListProps) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--pd-border)] bg-[var(--pd-surface)] lg:flex">
      <div className="flex h-16 items-center border-b border-[var(--pd-border)] px-5">
        <Link
          to="/"
          aria-label="Moura home"
          className="inline-flex items-center rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] focus-visible:ring-offset-2"
        >
          <ProDriversLogo />
        </Link>
      </div>
      <WorkspaceNavList {...props} />
    </aside>
  );
}
