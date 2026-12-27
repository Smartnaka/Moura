import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Car,
  CheckCheck,
  ChevronRight,
  Compass,
  Menu,
  Plus,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDateTimeFull, type NotificationItem } from '../lib/format';
import {
  getDashboardRoute,
  getSafeRedirect,
  isOnboardingRoute,
} from '../lib/routes';
import { AccountMenu } from './AccountMenu';
import { ProDriversLogo } from './ProDriversLogo';
import { cn } from './ui';

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
  to?: string;
  isStatic?: boolean;
}

interface DashboardShellProps {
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
  const navigate = useNavigate();
  const drawerId = useId();
  const notifPopoverId = useId();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const notifTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoadingNotifs(true);
    try {
      const res = await apiRequest<{
        notifications: NotificationItem[];
        unreadCount: number;
      }>('/api/notifications');
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // Keep quiet in header polling if transiently offline
    } finally {
      setLoadingNotifs(false);
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Close transient overlays on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname, location.search]);

  // Close notification popover on outside mouse or touch event
  useEffect(() => {
    if (!notifOpen) return;
    function handlePointerDown(e: MouseEvent | TouchEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [notifOpen]);

  // Close mobile drawer or notification popover on Escape and restore focus
  useEffect(() => {
    if (!mobileMenuOpen && !notifOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (notifOpen) {
        event.preventDefault();
        setNotifOpen(false);
        notifTriggerRef.current?.focus();
      } else if (mobileMenuOpen) {
        event.preventDefault();
        setMobileMenuOpen(false);
        mobileTriggerRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, notifOpen]);

  // Lock body scroll and focus close button when mobile drawer opens
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    mobileCloseRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  // Close mobile drawer when switching to desktop viewport
  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    function handleMediaChange(event: MediaQueryListEvent) {
      if (event.matches) {
        setMobileMenuOpen(false);
      }
    }
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  async function handleNotificationClick(item: NotificationItem) {
    if (!item.isRead) {
      try {
        await apiRequest(`/api/notifications/${item.id}/read`, {
          method: 'PATCH',
        });
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore read error
      }
    }
    setNotifOpen(false);
    const safeLink = getSafeRedirect(item.linkUrl, '', {
      role: user?.role,
      allowOnboarding: false,
    });
    if (safeLink) {
      navigate(safeLink);
    }
  }

  async function handleMarkAllRead() {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore error
    }
  }

  const dashboardHome = user ? getDashboardRoute(user.role) : '/dashboard';
  const onOnboardingPage = isOnboardingRoute(location.pathname);
  const showCustomerBookingLinks = user?.role === 'CUSTOMER';
  const showOnboardingGuide = Boolean(
    user &&
      user.role !== 'ADMIN' &&
      !user.onboardingCompleted &&
      !onOnboardingPage
  );

  const secondaryLinkClasses =
    'flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--pd-ink-muted)] transition-colors hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)]';

  const renderNavList = (closeDrawer?: () => void) => (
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
                    onClick={() => closeDrawer?.()}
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
                    closeDrawer?.();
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
            {showCustomerBookingLinks ? (
              <>
                <Link
                  to="/drivers"
                  onClick={() => closeDrawer?.()}
                  className={secondaryLinkClasses}
                >
                  <Users className="h-4 w-4 shrink-0" />
                  <span>Hire a Driver</span>
                </Link>
                <Link
                  to="/cars"
                  onClick={() => closeDrawer?.()}
                  className={secondaryLinkClasses}
                >
                  <Car className="h-4 w-4 shrink-0" />
                  <span>Rent a Car</span>
                </Link>
                <Link
                  to="/book"
                  onClick={() => closeDrawer?.()}
                  className={secondaryLinkClasses}
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>Book a Trip</span>
                </Link>
              </>
            ) : (
              <Link
                to="/"
                onClick={() => closeDrawer?.()}
                className={secondaryLinkClasses}
              >
                <Store className="h-4 w-4 shrink-0" />
                <span>Public Marketplace</span>
              </Link>
            )}
            {showOnboardingGuide ? (
              <Link
                to="/onboarding"
                onClick={() => closeDrawer?.()}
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

  return (
    <div className="flex min-h-screen bg-[var(--pd-bg)] text-[var(--pd-ink)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--pd-border)] bg-[var(--pd-surface)] lg:flex">
        <div className="flex h-16 items-center border-b border-[var(--pd-border)] px-5">
          <Link
            to="/"
            aria-label="ProDrivers home"
            className="inline-flex items-center rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] focus-visible:ring-offset-2"
          >
            <ProDriversLogo />
          </Link>
        </div>
        {renderNavList()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen ? (
        <div
          id={drawerId}
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation menu"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-[var(--pd-ink)]/35 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[var(--pd-border)] bg-[var(--pd-surface)] shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[var(--pd-border)] px-4">
              <Link
                to="/"
                aria-label="ProDrivers home"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] focus-visible:ring-offset-2"
              >
                <ProDriversLogo />
              </Link>
              <button
                ref={mobileCloseRef}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  mobileTriggerRef.current?.focus();
                }}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--pd-ink-muted)] hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavList(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--pd-border)] bg-[var(--pd-surface)]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={mobileTriggerRef}
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMobileMenuOpen(true);
              }}
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileMenuOpen ? drawerId : undefined}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink)] hover:border-[var(--pd-border-strong)] hover:bg-[var(--pd-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] lg:hidden cursor-pointer"
              aria-label="Open workspace navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-1.5 text-xs text-[var(--pd-ink-muted)]">
              <Link
                to={dashboardHome}
                className="hidden truncate rounded hover:text-[var(--pd-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] sm:inline"
              >
                {workspaceLabel}
              </Link>
              <ChevronRight
                aria-hidden="true"
                className="hidden h-3.5 w-3.5 shrink-0 text-[var(--pd-ink-subtle)] sm:inline"
              />
              <span className="truncate font-semibold text-[var(--pd-ink)]">
                {sectionLabel}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {primaryAction ? (
              <div className="hidden shrink-0 sm:block">{primaryAction}</div>
            ) : null}

            {/* Notifications Popover */}
            <div className="relative" ref={notifRef}>
              <button
                ref={notifTriggerRef}
                type="button"
                aria-haspopup="true"
                aria-expanded={notifOpen}
                aria-controls={notifOpen ? notifPopoverId : undefined}
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  if (next) loadNotifications();
                }}
                className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink-muted)] transition-colors hover:border-[var(--pd-border-strong)] hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] lg:h-10 lg:w-10 cursor-pointer"
                aria-label="View notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--pd-primary)] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                ) : null}
              </button>

              {notifOpen ? (
                <div
                  id={notifPopoverId}
                  className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--pd-border)] bg-[var(--pd-surface)] shadow-[0_12px_32px_-12px_rgba(18,23,20,0.18)]"
                >
                  <div className="flex items-center justify-between border-b border-[var(--pd-border)] px-4 py-3">
                    <span className="text-xs font-semibold text-[var(--pd-ink)]">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 rounded text-xs font-semibold text-[var(--pd-primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>Mark all read</span>
                      </button>
                    ) : null}
                  </div>

                  <div className="max-h-80 divide-y divide-[var(--pd-border)] overflow-y-auto">
                    {loadingNotifs && notifications.length === 0 ? (
                      <div className="p-4 text-xs text-[var(--pd-ink-muted)]">
                        Loading notifications...
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[var(--pd-ink-muted)]">
                        No notifications yet. Booking updates and payment confirmations appear here.
                      </div>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={cn(
                            'block w-full px-4 py-3 text-left transition-colors hover:bg-[var(--pd-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pd-primary)] cursor-pointer',
                            !n.isRead
                              ? 'bg-[var(--pd-primary-soft)]/50'
                              : 'bg-[var(--pd-surface)]'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--pd-ink)]">
                              {n.title}
                            </span>
                            {!n.isRead ? (
                              <span className="text-[11px] font-semibold text-[var(--pd-primary)]">
                                New
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--pd-ink-muted)]">
                            {n.message}
                          </p>
                          <p className="mt-1 font-mono text-[11px] text-[var(--pd-ink-subtle)] tabular-nums">
                            {formatDateTimeFull(n.createdAt)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Account Profile Dropdown (sole logout entry) */}
            <AccountMenu
              isWorkspace
              hideNameOnMobile
              onOpenChange={(open) => {
                if (open) setNotifOpen(false);
              }}
            />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--pd-ink)] sm:text-3xl">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="mt-1 text-sm text-[var(--pd-ink-muted)]">{subtitle}</p>
                ) : null}
              </div>
              {primaryAction ? (
                <div className="sm:hidden">{primaryAction}</div>
              ) : null}
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
