import React from 'react';
import { Menu } from 'lucide-react';
import { AccountMenu } from '../AccountMenu';
import { Breadcrumbs } from './Breadcrumbs';
import { NotificationMenu } from './NotificationMenu';

export interface DashboardHeaderProps {
  workspaceLabel: string;
  workspaceTo: string;
  sectionLabel: string;
  primaryAction?: React.ReactNode;
  mobileMenuOpen: boolean;
  drawerId: string;
  mobileTriggerRef: React.RefObject<HTMLButtonElement | null>;
  onOpenMobileMenu: () => void;
  notifOpen: boolean;
  onNotifOpenChange: (open: boolean) => void;
}

export function DashboardHeader({
  workspaceLabel,
  workspaceTo,
  sectionLabel,
  primaryAction,
  mobileMenuOpen,
  drawerId,
  mobileTriggerRef,
  onOpenMobileMenu,
  notifOpen,
  onNotifOpenChange,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--pd-border)] bg-[var(--pd-surface)]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          ref={mobileTriggerRef}
          type="button"
          onClick={() => {
            onNotifOpenChange(false);
            onOpenMobileMenu();
          }}
          aria-expanded={mobileMenuOpen}
          aria-controls={mobileMenuOpen ? drawerId : undefined}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink)] hover:border-[var(--pd-border-strong)] hover:bg-[var(--pd-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] lg:hidden cursor-pointer"
          aria-label="Open workspace navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Breadcrumbs
          workspaceLabel={workspaceLabel}
          workspaceTo={workspaceTo}
          sectionLabel={sectionLabel}
        />
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {primaryAction ? (
          <div className="hidden shrink-0 sm:block">{primaryAction}</div>
        ) : null}

        <NotificationMenu open={notifOpen} onOpenChange={onNotifOpenChange} />

        {/* Sole logout entry across authenticated workspace */}
        <AccountMenu
          isWorkspace
          hideNameOnMobile
          onOpenChange={(open) => {
            if (open) onNotifOpenChange(false);
          }}
        />
      </div>
    </header>
  );
}

export { DashboardHeader as DashboardNavbar };
