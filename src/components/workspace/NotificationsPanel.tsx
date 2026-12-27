import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { formatDateTimeFull, type NotificationItem } from '../../lib/format';
import { getSafeRedirect } from '../../lib/routes';
import { Button, Card, EmptyState, Input, cn } from '../ui';
import { WorkspaceAlert, WorkspaceSkeleton } from './DashboardContent';

type NotificationFilter = 'ALL' | 'UNREAD' | 'BOOKING' | 'PAYMENT' | 'VERIFICATION';

const FILTER_OPTIONS: { id: NotificationFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'UNREAD', label: 'Unread' },
  { id: 'BOOKING', label: 'Bookings' },
  { id: 'PAYMENT', label: 'Payments' },
  { id: 'VERIFICATION', label: 'Verification' },
];

export function NotificationsPanel() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState<NotificationFilter>('ALL');
  const [query, setQuery] = useState('');
  const [markingAll, setMarkingAll] = useState(false);

  const [bookingAlerts, setBookingAlerts] = useState(
    user?.notificationPrefs?.bookingAlerts ?? true
  );
  const [paymentAlerts, setPaymentAlerts] = useState(
    user?.notificationPrefs?.paymentAlerts ?? true
  );
  const [marketingEmails, setMarketingEmails] = useState(
    user?.notificationPrefs?.marketingEmails ?? false
  );
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsMessage, setPrefsMessage] = useState<string | null>(null);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.notificationPrefs) return;
    setBookingAlerts(user.notificationPrefs.bookingAlerts);
    setPaymentAlerts(user.notificationPrefs.paymentAlerts);
    setMarketingEmails(user.notificationPrefs.marketingEmails);
  }, [user?.notificationPrefs]);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        notifications: NotificationItem[];
        unreadCount: number;
      }>('/api/notifications');
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load notifications.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const filteredNotifications = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notifications.filter((item) => {
      if (filter === 'UNREAD' && item.isRead) return false;
      if (
        filter !== 'ALL' &&
        filter !== 'UNREAD' &&
        !item.type.toUpperCase().includes(filter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    });
  }, [notifications, filter, query]);

  async function handleMarkRead(item: NotificationItem, shouldNavigate: boolean) {
    setError(null);
    if (!item.isRead) {
      try {
        await apiRequest(`/api/notifications/${item.id}/read`, {
          method: 'PATCH',
        });
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Unable to update notification.'
        );
        return;
      }
    }

    if (shouldNavigate) {
      const safeLink = getSafeRedirect(item.linkUrl, '', {
        role: user?.role,
        allowOnboarding: false,
      });
      if (safeLink) {
        navigate(safeLink);
      }
    }
  }

  async function handleMarkAllRead() {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      setMessage('All notifications marked as read.');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to mark notifications as read.'
      );
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    if (savingPrefs) return;
    setSavingPrefs(true);
    setPrefsMessage(null);
    setPrefsError(null);
    try {
      await apiRequest('/api/account/me', {
        method: 'PATCH',
        body: JSON.stringify({
          notificationPrefs: {
            bookingAlerts,
            paymentAlerts,
            marketingEmails,
          },
        }),
      });
      await refreshUser();
      setPrefsMessage('Notification preferences updated.');
    } catch (err: unknown) {
      setPrefsError(
        err instanceof Error
          ? err.message
          : 'Unable to save notification preferences.'
      );
    } finally {
      setSavingPrefs(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        {message ? <WorkspaceAlert variant="success" message={message} /> : null}
        {error ? (
          <WorkspaceAlert
            variant="error"
            message={error}
            onRetry={loadNotifications}
          />
        ) : null}

        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--pd-border)] bg-[var(--pd-bg)] p-1">
              {FILTER_OPTIONS.map((opt) => {
                const count =
                  opt.id === 'ALL'
                    ? notifications.length
                    : opt.id === 'UNREAD'
                      ? unreadCount
                      : notifications.filter((n) =>
                          n.type.toUpperCase().includes(opt.id)
                        ).length;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilter(opt.id)}
                    className={cn(
                      'cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                      filter === opt.id
                        ? 'bg-[var(--pd-primary)] text-white'
                        : 'text-[var(--pd-ink-muted)] hover:bg-[var(--pd-surface)] hover:text-[var(--pd-ink)]'
                    )}
                  >
                    {opt.label} ({count})
                  </button>
                );
              })}
            </div>

            <Button
              size="sm"
              variant="outline"
              disabled={unreadCount === 0 || markingAll}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>{markingAll ? 'Updating...' : 'Mark all read'}</span>
            </Button>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pd-ink-subtle)]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notifications by title, booking code, or message..."
              className="pl-9"
              aria-label="Search notifications"
            />
          </div>
        </Card>

        {loading ? (
          <WorkspaceSkeleton rows={4} />
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            title="No notifications match this filter"
            description="Booking confirmations, payment receipts, verification updates, and alerts appear here."
          />
        ) : (
          <Card className="divide-y divide-[var(--pd-border)] overflow-hidden">
            {filteredNotifications.map((item) => {
              const hasSafeLink = Boolean(
                getSafeRedirect(item.linkUrl, '', {
                  role: user?.role,
                  allowOnboarding: false,
                })
              );

              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex flex-col justify-between gap-3 p-4 transition-colors sm:flex-row sm:items-start',
                    !item.isRead
                      ? 'bg-[var(--pd-primary-soft)]/45'
                      : 'bg-[var(--pd-surface)]'
                  )}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={cn(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                        !item.isRead
                          ? 'border-[var(--pd-primary)]/25 bg-[var(--pd-surface)] text-[var(--pd-primary)]'
                          : 'border-[var(--pd-border)] bg-[var(--pd-surface-muted)] text-[var(--pd-ink-subtle)]'
                      )}
                    >
                      <Bell className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[var(--pd-ink)]">
                          {item.title}
                        </p>
                        {!item.isRead ? (
                          <span className="text-[11px] font-semibold text-[var(--pd-primary)]">
                            Unread
                          </span>
                        ) : null}
                        <span className="font-mono text-[10px] font-medium uppercase tracking-wide text-[var(--pd-ink-subtle)]">
                          {item.type}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--pd-ink-muted)]">
                        {item.message}
                      </p>
                      <p className="mt-1.5 font-mono text-[11px] text-[var(--pd-ink-subtle)] tabular-nums">
                        {formatDateTimeFull(item.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:pl-2">
                    {!item.isRead ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleMarkRead(item, false)}
                      >
                        Mark read
                      </Button>
                    ) : null}
                    {hasSafeLink ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleMarkRead(item, true)}
                      >
                        View
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </div>

      <Card className="h-fit p-6 lg:col-span-4">
        <h2 className="font-display text-base font-semibold text-[var(--pd-ink)]">
          Alert Preferences
        </h2>
        <p className="mt-1 text-xs text-[var(--pd-ink-muted)]">
          Choose which ProDrivers notifications and emails are sent to your account.
        </p>

        <form onSubmit={handleSavePreferences} className="mt-5 space-y-4">
          <label className="flex cursor-pointer items-start gap-3 text-xs text-[var(--pd-ink-muted)]">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={bookingAlerts}
              onChange={(e) => setBookingAlerts(e.target.checked)}
            />
            <span>
              <span className="block font-semibold text-[var(--pd-ink)]">
                Booking & Trip Updates
              </span>
              Confirmations, assignments, schedule changes, and completion alerts.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 text-xs text-[var(--pd-ink-muted)]">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={paymentAlerts}
              onChange={(e) => setPaymentAlerts(e.target.checked)}
            />
            <span>
              <span className="block font-semibold text-[var(--pd-ink)]">
                Payments & Payouts
              </span>
              Paystack verification receipts, refunds, and partner payout notices.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 text-xs text-[var(--pd-ink-muted)]">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={marketingEmails}
              onChange={(e) => setMarketingEmails(e.target.checked)}
            />
            <span>
              <span className="block font-semibold text-[var(--pd-ink)]">
                Announcements & Offers
              </span>
              Corporate mobility updates and seasonal Lagos rate announcements.
            </span>
          </label>

          {prefsMessage ? (
            <WorkspaceAlert variant="success" message={prefsMessage} />
          ) : null}
          {prefsError ? (
            <WorkspaceAlert variant="error" message={prefsError} />
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={savingPrefs}
            className="w-full"
          >
            {savingPrefs ? 'Saving Preferences...' : 'Save Preferences'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
