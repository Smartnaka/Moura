import React from 'react';
import { DashboardShell } from '../DashboardShell';
import { useAuth } from '../../context/AuthContext';
import {
  getDashboardTabRoute,
  getWorkspaceLabel,
} from '../../lib/routes';
import { buildRoleNavItems, type DashboardNavItem } from './navigation';

export interface ServiceWorkspaceFrameProps {
  sectionLabel: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * Wraps authenticated service pages (/drivers, /cars, /book and their /app variants)
 * in the unified workspace navigation shell so signed-in users see role-based sidebar
 * links, active marketplace navigation, notifications, and the shared AccountMenu.
 */
export function ServiceWorkspaceFrame({
  sectionLabel,
  title,
  subtitle,
  children,
}: ServiceWorkspaceFrameProps) {
  const { user } = useAuth();
  const role = user?.role ?? 'CUSTOMER';

  const navItems: DashboardNavItem[] = buildRoleNavItems(role).map((item) => ({
    ...item,
    to: getDashboardTabRoute(role, item.id),
  }));

  return (
    <DashboardShell
      workspaceLabel={getWorkspaceLabel(role)}
      sectionLabel={sectionLabel}
      title={title}
      subtitle={subtitle}
      navItems={navItems}
      activeNav=""
      hidePageHeader
    >
      {children}
    </DashboardShell>
  );
}
