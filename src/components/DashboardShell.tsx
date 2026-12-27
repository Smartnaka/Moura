import React, { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardRoute, isOnboardingRoute } from '../lib/routes';
import {
  DashboardContent,
  DashboardHeader,
  DashboardSidebar,
  MobileNavigation,
  PageHeader,
  type DashboardNavItem,
} from './workspace';

export type { DashboardNavItem };

export interface DashboardShellProps {
  workspaceLabel: string;
  sectionLabel: string;
  title: string;
  subtitle?: string;
  navItems: DashboardNavItem[];
  activeNav: string;
  onNavChange?: (id: string) => void;
  primaryAction?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  workspaceLabel,
  sectionLabel,
  title,
  subtitle,
  navItems,
  activeNav,
  onNavChange,
  primaryAction,
  children,
}: DashboardShellProps) {
  const { user } = useAuth();
  const location = useLocation();
  const drawerId = useId();
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Close transient overlays on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname, location.search]);

  const dashboardHome = user ? getDashboardRoute(user.role) : '/dashboard';
  const onOnboardingPage = isOnboardingRoute(location.pathname);
  const showOnboardingGuide = Boolean(
    user &&
      user.role !== 'ADMIN' &&
      !user.onboardingCompleted &&
      !onOnboardingPage
  );

  const navProps = {
    workspaceLabel,
    navItems,
    activeNav,
    onNavChange,
    role: user?.role,
    showOnboardingGuide,
  };

  return (
    <div className="flex min-h-screen bg-[var(--pd-bg)] text-[var(--pd-ink)]">
      <DashboardSidebar {...navProps} />

      <MobileNavigation
        {...navProps}
        id={drawerId}
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        triggerRef={mobileTriggerRef}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          workspaceLabel={workspaceLabel}
          workspaceTo={dashboardHome}
          sectionLabel={sectionLabel}
          primaryAction={primaryAction}
          mobileMenuOpen={mobileMenuOpen}
          drawerId={drawerId}
          mobileTriggerRef={mobileTriggerRef}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          notifOpen={notifOpen}
          onNotifOpenChange={setNotifOpen}
        />

        <DashboardContent>
          <PageHeader
            title={title}
            subtitle={subtitle}
            primaryAction={primaryAction}
          />
          {children}
        </DashboardContent>
      </div>
    </div>
  );
}

export { DashboardShell as WorkspaceLayout };
