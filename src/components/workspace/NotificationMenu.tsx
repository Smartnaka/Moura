import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { formatDateTimeFull, type NotificationItem } from '../../lib/format';
import { getDashboardTabRoute, getSafeRedirect } from '../../lib/routes';
import { cn } from '../ui';

export interface NotificationMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NotificationMenu({ open, onOpenChange }: NotificationMenuProps) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const popoverId = useId();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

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
      // Keep header polling quiet when transiently offline
    } finally {
      setLoadingNotifs(false);
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Close popover on route change
  useEffect(() => {
    onOpenChange(false);
  }, [location.pathname, location.search, onOpenChange]);

  // Close popover on outside pointer or touch event
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [open, onOpenChange]);

  // Close popover on Escape and return focus to trigger
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onOpenChange(false);
      triggerRef.current?.focus();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onOpenChange]);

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
    onOpenChange(false);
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

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        onClick={() => {
          const next = !open;
          onOpenChange(next);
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

      {open ? (
        <div
          id={popoverId}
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

          {user ? (
            <div className="border-t border-[var(--pd-border)] px-4 py-2.5 text-center">
              <Link
                to={getDashboardTabRoute(user.role, 'NOTIFICATIONS')}
                onClick={() => onOpenChange(false)}
                className="text-xs font-semibold text-[var(--pd-primary)] hover:underline"
              >
                View all notifications & preferences
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
