import type React from 'react';
import {
  Bell,
  Calendar,
  CalendarOff,
  Car,
  CreditCard,
  DollarSign,
  FileText,
  LayoutDashboard,
  Percent,
  Plus,
  Settings,
  ShieldCheck,
  Store,
  UserCheck,
  Users,
} from 'lucide-react';
import type { UserRole } from '../../lib/routes';

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
  to?: string;
  isStatic?: boolean;
}

export interface WorkspaceNavDefinition {
  id: string;
  label: string;
  sectionLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface MarketplaceLink {
  id: 'drivers' | 'cars' | 'book' | 'marketplace';
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const ROLE_NAV_DEFINITIONS: Record<UserRole, readonly WorkspaceNavDefinition[]> = {
  CUSTOMER: [
    {
      id: 'BOOKINGS',
      label: 'Bookings',
      sectionLabel: 'Bookings',
      icon: Car,
    },
    {
      id: 'PAYMENTS',
      label: 'Payments',
      sectionLabel: 'Payments',
      icon: CreditCard,
    },
    {
      id: 'NOTIFICATIONS',
      label: 'Notifications',
      sectionLabel: 'Notifications & Alerts',
      icon: Bell,
    },
    {
      id: 'SETTINGS',
      label: 'Account Settings',
      sectionLabel: 'Account Settings',
      icon: Settings,
    },
  ],
  DRIVER: [
    {
      id: 'OVERVIEW',
      label: 'Overview',
      sectionLabel: 'Overview',
      icon: LayoutDashboard,
    },
    {
      id: 'JOBS',
      label: 'Jobs & Assignments',
      sectionLabel: 'Jobs & Assignments',
      icon: Calendar,
    },
    {
      id: 'AVAILABILITY',
      label: 'Availability',
      sectionLabel: 'Availability',
      icon: CalendarOff,
    },
    {
      id: 'EARNINGS',
      label: 'Earnings',
      sectionLabel: 'Earnings',
      icon: DollarSign,
    },
    {
      id: 'PROFILE',
      label: 'Profile & Docs',
      sectionLabel: 'Profile & Verification',
      icon: UserCheck,
    },
    {
      id: 'NOTIFICATIONS',
      label: 'Notifications',
      sectionLabel: 'Notifications & Alerts',
      icon: Bell,
    },
    {
      id: 'SETTINGS',
      label: 'Account Settings',
      sectionLabel: 'Account Settings',
      icon: Settings,
    },
  ],
  VEHICLE_OWNER: [
    {
      id: 'OVERVIEW',
      label: 'Overview',
      sectionLabel: 'Overview',
      icon: LayoutDashboard,
    },
    {
      id: 'VEHICLES',
      label: 'My Vehicles',
      sectionLabel: 'My Vehicles',
      icon: Car,
    },
    {
      id: 'AVAILABILITY',
      label: 'Availability',
      sectionLabel: 'Vehicle Availability',
      icon: CalendarOff,
    },
    {
      id: 'BOOKINGS',
      label: 'Rental Bookings',
      sectionLabel: 'Rental Bookings',
      icon: Calendar,
    },
    {
      id: 'EARNINGS',
      label: 'Earnings',
      sectionLabel: 'Earnings',
      icon: DollarSign,
    },
    {
      id: 'NOTIFICATIONS',
      label: 'Notifications',
      sectionLabel: 'Notifications & Alerts',
      icon: Bell,
    },
    {
      id: 'SETTINGS',
      label: 'Account Settings',
      sectionLabel: 'Account Settings',
      icon: Settings,
    },
  ],
  ADMIN: [
    {
      id: 'VERIFICATIONS',
      label: 'Verifications & KPIs',
      sectionLabel: 'Verifications & Overview',
      icon: ShieldCheck,
    },
    {
      id: 'BOOKINGS',
      label: 'Bookings & Disputes',
      sectionLabel: 'Bookings & Disputes',
      icon: Calendar,
    },
    {
      id: 'PAYMENTS',
      label: 'Payments Ledger',
      sectionLabel: 'Payments & Ledger',
      icon: CreditCard,
    },
    {
      id: 'USERS',
      label: 'Users & Roles',
      sectionLabel: 'Users & Roles',
      icon: Users,
    },
    {
      id: 'AUDIT',
      label: 'Audit Log',
      sectionLabel: 'Security Audit Log',
      icon: FileText,
    },
    {
      id: 'NOTIFICATIONS',
      label: 'Notifications',
      sectionLabel: 'Notifications & Alerts',
      icon: Bell,
    },
    {
      id: 'SETTINGS',
      label: 'Commission & Account',
      sectionLabel: 'Commission & Settings',
      icon: Percent,
    },
  ],
};

export function buildRoleNavItems(
  role: UserRole,
  badges?: Partial<Record<string, number | string | undefined>>,
): DashboardNavItem[] {
  return ROLE_NAV_DEFINITIONS[role].map((item) => ({
    id: item.id,
    label: item.label,
    icon: item.icon,
    badge: badges?.[item.id],
  }));
}

export function getRoleSectionLabel(role: UserRole, tabId: string): string {
  const match = ROLE_NAV_DEFINITIONS[role].find((item) => item.id === tabId);
  return match?.sectionLabel ?? match?.label ?? 'Overview';
}

export function getMarketplaceLinks(role?: UserRole): MarketplaceLink[] {
  if (role === 'CUSTOMER') {
    return [
      { id: 'drivers', label: 'Hire a Driver', to: '/drivers', icon: Users },
      { id: 'cars', label: 'Rent a Car', to: '/cars', icon: Car },
      { id: 'book', label: 'Book a Trip', to: '/book', icon: Plus },
    ];
  }

  return [
    { id: 'marketplace', label: 'Public Marketplace', to: '/', icon: Store },
  ];
}
