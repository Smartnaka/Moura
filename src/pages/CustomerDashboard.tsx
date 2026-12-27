import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Car,
  CreditCard,
  Download,
  MessageSquareWarning,
  Printer,
  Search,
  Star,
  UserCheck,
} from 'lucide-react';
import { AccountSettingsPanel } from '../components/AccountSettingsPanel';
import { DashboardShell } from '../components/DashboardShell';
import {
  MetricCard,
  NotificationsPanel,
  WorkspaceAlert,
  WorkspaceSkeleton,
  buildRoleNavItems,
  getRoleSectionLabel,
} from '../components/workspace';
import {
  Button,
  Card,
  EmptyState,
  Input,
  StatusText,
  Textarea,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { downloadCsv } from '../lib/export';
import {
  formatDateTimeFull,
  formatNaira,
  getStatusLabel,
  type BookingRecord,
} from '../lib/format';
import { getWorkspaceLabel, parseTabParam } from '../lib/routes';

interface PaymentRecord {
  id: number;
  bookingId: number;
  bookingCode: string;
  serviceType: string;
  pickupLocation: string;
  reference: string;
  amountNgn: number;
  status: string;
  channel: string | null;
  paidAt: string | null;
  createdAt: string;
}

type CustomerTab = 'BOOKINGS' | 'PAYMENTS' | 'NOTIFICATIONS' | 'SETTINGS';

const CUSTOMER_TABS = ['BOOKINGS', 'PAYMENTS', 'NOTIFICATIONS', 'SETTINGS'] as const;

export function CustomerDashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = parseTabParam(searchParams.get('tab'), CUSTOMER_TABS, 'BOOKINGS');
  const setTab = useCallback(
    (nextTab: CustomerTab) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextTab === 'BOOKINGS') {
            next.delete('tab');
          } else {
            next.set('tab', nextTab.toLowerCase());
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const [bookingFilter, setBookingFilter] = useState<
    'ALL' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED'
  >('ALL');
  const [bookingSearch, setBookingSearch] = useState('');

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [reviewBookingId, setReviewBookingId] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const [disputeBookingId, setDisputeBookingId] = useState<number | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, pRes] = await Promise.all([
        apiRequest<{ bookings: BookingRecord[] }>('/api/bookings'),
        apiRequest<{ payments: PaymentRecord[] }>('/api/payments/my'),
      ]);
      setBookings(bRes.bookings);
      setPayments(pRes.payments);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const verifyRef = searchParams.get('verify_ref');
    if (verifyRef) {
      apiRequest('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({ reference: verifyRef }),
      })
        .then(() => {
          setBanner(`Paystack payment ${verifyRef} verified and confirmed.`);
          loadData();
        })
        .catch((err) =>
          setError(err instanceof Error ? err.message : 'Verification failed.')
        )
        .finally(() => {
          setSearchParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              next.delete('verify_ref');
              next.delete('tab');
              return next;
            },
            { replace: true }
          );
        });
    }
  }, [searchParams, loadData, setSearchParams]);

  async function handlePayNow(booking: BookingRecord) {
    setError(null);
    try {
      const init = await apiRequest<{
        mode: string;
        reference: string;
        authorizationUrl?: string;
      }>('/api/payments/initialize', {
        method: 'POST',
        body: JSON.stringify({ bookingId: booking.id }),
      });

      if (init.authorizationUrl) {
        window.location.assign(init.authorizationUrl);
        return;
      }

      if (init.mode !== 'SANDBOX_UNCONFIGURED') {
        throw new Error('Paystack did not return a checkout URL.');
      }

      await apiRequest('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({ reference: init.reference, sandboxConfirm: true }),
      });
      setBanner(`Test payment verified for ${booking.bookingCode}.`);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Payment error.');
    }
  }

  async function handleCancel(bookingId: number) {
    setError(null);
    try {
      const res = await apiRequest<{ booking: BookingRecord }>(
        `/api/bookings/${bookingId}/cancel`,
        { method: 'POST' }
      );
      setConfirmCancelId(null);
      setBanner(
        res.booking.status === 'REFUNDED'
          ? `Booking ${res.booking.bookingCode} cancelled and Paystack refund initiated.`
          : `Booking ${res.booking.bookingCode} cancelled.`
      );
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewBookingId) return;
    setError(null);
    try {
      await apiRequest(`/api/bookings/${reviewBookingId}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setReviewBookingId(null);
      setComment('');
      setBanner('Thank you. Your verified review has been published.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit review.');
    }
  }

  async function handleSubmitDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!disputeBookingId) return;
    setError(null);
    try {
      await apiRequest(`/api/bookings/${disputeBookingId}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason: disputeReason }),
      });
      setDisputeBookingId(null);
      setDisputeReason('');
      setBanner('Issue submitted to ProDrivers Operations.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    }
  }

  const upcomingBookings = bookings.filter((b) =>
    ['PENDING', 'AWAITING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS'].includes(b.status)
  );
  const completedBookings = bookings.filter((b) => b.status === 'COMPLETED');
  const cancelledBookings = bookings.filter((b) =>
    ['CANCELLED', 'REFUNDED'].includes(b.status)
  );

  const profileChecks = [
    { label: 'Full name', done: Boolean(user?.fullName) },
    { label: 'Phone number', done: Boolean(user?.phone && user.phone.trim().length > 5) },
    { label: 'Default pickup', done: Boolean(user?.defaultPickupLocation) },
    { label: 'Onboarding setup', done: Boolean(user?.onboardingCompleted) },
  ];
  const profilePct = Math.round(
    (profileChecks.filter((c) => c.done).length / profileChecks.length) * 100
  );

  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === 'UPCOMING') {
      if (!['PENDING', 'AWAITING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS'].includes(b.status)) {
        return false;
      }
    } else if (bookingFilter === 'COMPLETED') {
      if (b.status !== 'COMPLETED') return false;
    } else if (bookingFilter === 'CANCELLED') {
      if (!['CANCELLED', 'REFUNDED'].includes(b.status)) return false;
    }

    if (bookingSearch.trim()) {
      const q = bookingSearch.trim().toLowerCase();
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.pickupLocation.toLowerCase().includes(q) ||
        (b.driverName || '').toLowerCase().includes(q) ||
        (b.vehicleName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const firstName = user?.fullName.split(' ')[0] || 'there';
  const showBookingsEmpty = !loading && tab === 'BOOKINGS' && bookings.length === 0;

  const paidTotalNgn = payments
    .filter((p) => ['PAID', 'SUCCESS', 'VERIFIED', 'COMPLETED'].includes(p.status.toUpperCase()))
    .reduce((sum, p) => sum + (p.amountNgn || 0), 0);

  const navItems = buildRoleNavItems('CUSTOMER', {
    BOOKINGS: upcomingBookings.length > 0 ? upcomingBookings.length : undefined,
    PAYMENTS: payments.length > 0 ? payments.length : undefined,
  });

  return (
    <DashboardShell
      workspaceLabel={getWorkspaceLabel('CUSTOMER')}
      sectionLabel={getRoleSectionLabel('CUSTOMER', tab)}
      title={`Welcome back, ${firstName}`}
      subtitle="Manage your Lagos driver hires, rentals, and Naira receipts."
      navItems={navItems}
      activeNav={tab}
      onNavChange={(id) => setTab(id as CustomerTab)}
      primaryAction={
        <Link to="/book">
          <Button variant={showBookingsEmpty ? 'outline' : 'primary'} size="sm">
            <span>Book a trip</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      }
    >

      {/* Two Quick-Action Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Link
          to="/drivers"
          className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] focus-visible:ring-offset-2"
        >
          <Card className="flex items-center justify-between gap-4 p-4 transition-all duration-150 group-hover:border-[var(--pd-border-strong)] group-hover:shadow-sm sm:p-5">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--pd-primary-soft)] text-[var(--pd-primary)]">
                <UserCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-[var(--pd-ink)]">
                  Hire a driver
                </h2>
                <p className="mt-0.5 truncate text-xs text-[var(--pd-ink-muted)]">
                  Book an FRSC &amp; LASDRI-verified driver for your car.
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--pd-ink-subtle)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--pd-primary)]" />
          </Card>
        </Link>

        <Link
          to="/cars"
          className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] focus-visible:ring-offset-2"
        >
          <Card className="flex items-center justify-between gap-4 p-4 transition-all duration-150 group-hover:border-[var(--pd-border-strong)] group-hover:shadow-sm sm:p-5">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--pd-accent-soft)] text-[var(--pd-accent)]">
                <Car className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-[var(--pd-ink)]">
                  Rent a car
                </h2>
                <p className="mt-0.5 truncate text-xs text-[var(--pd-ink-muted)]">
                  Daily or weekly sedans, SUVs, and vans across Lagos.
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--pd-ink-subtle)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--pd-primary)]" />
          </Card>
        </Link>
      </div>

      {/* Feedback Banners */}
      {banner ? (
        <WorkspaceAlert variant="success" message={banner} className="mt-5 mb-0" />
      ) : null}
      {error ? (
        <WorkspaceAlert
          variant="error"
          message={error}
          onRetry={loadData}
          className="mt-5 mb-0"
        />
      ) : null}

      {/* Summary Metrics (derived strictly from loaded bookings & payments) */}
      {!loading && tab !== 'SETTINGS' ? (
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MetricCard label="Total Bookings" value={bookings.length} />
          <MetricCard label="Upcoming / Active" value={upcomingBookings.length} />
          <MetricCard label="Completed Trips" value={completedBookings.length} />
          <MetricCard label="Verified Paid" value={formatNaira(paidTotalNgn)} />
        </div>
      ) : null}

      {/* Section Content */}
      <div className="mt-5">
        {tab === 'BOOKINGS' ? (
          loading ? (
            <WorkspaceSkeleton rows={3} />
          ) : bookings.length === 0 ? (
            <Card className="px-5 py-8 text-center sm:px-8 sm:py-10">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--pd-primary-soft)] text-[var(--pd-primary)]">
                <Car className="h-5 w-5" />
              </div>
              <h2 className="mt-3.5 font-display text-lg font-bold text-[var(--pd-ink)]">
                No trips yet
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--pd-ink-muted)]">
                Hire a vetted driver or rent a car. Your trips will show up here.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link to="/drivers">
                  <Button variant="primary" size="md">
                    Hire a driver
                  </Button>
                </Link>
                <Link to="/cars">
                  <Button variant="outline" size="md">
                    Rent a car
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Filter & Search Bar */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--pd-border)] bg-[var(--pd-surface)] p-1">
                  {[
                    { id: 'ALL', label: 'All', count: bookings.length },
                    { id: 'UPCOMING', label: 'Upcoming', count: upcomingBookings.length },
                    { id: 'COMPLETED', label: 'Completed', count: completedBookings.length },
                    { id: 'CANCELLED', label: 'Cancelled', count: cancelledBookings.length },
                  ].map((f) => {
                    const active = bookingFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          setBookingFilter(
                            f.id as 'ALL' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED'
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] cursor-pointer ${
                          active
                            ? 'bg-[var(--pd-primary)] text-white'
                            : 'text-[var(--pd-ink-muted)] hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)]'
                        }`}
                      >
                        <span>{f.label}</span>
                        {f.count > 0 ? (
                          <span className="font-mono text-[11px] opacity-80 tabular-nums">
                            {f.count}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pd-ink-subtle)]" />
                  <Input
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search code, pickup, driver..."
                    aria-label="Search bookings"
                    className="pl-9"
                  />
                </div>
              </div>

              {filteredBookings.length === 0 ? (
                <EmptyState
                  icon={<Search className="h-5 w-5" />}
                  title="No matching trips"
                  description="Clear your search or switch status filter to see all trips."
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setBookingFilter('ALL');
                        setBookingSearch('');
                      }}
                    >
                      Reset filters
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-3.5">
                  {filteredBookings.map((b) => (
                    <Card
                      key={b.id}
                      className="p-4 transition-shadow duration-150 hover:shadow-sm sm:p-5"
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Link
                              to={`/dashboard/bookings/${b.id}`}
                              className="font-mono text-xs font-bold text-[var(--pd-ink)] hover:text-[var(--pd-primary)] focus-visible:outline-none focus-visible:underline"
                            >
                              {b.bookingCode}
                            </Link>
                            <StatusText status={b.status} />
                            {b.disputeStatus === 'OPEN' ? (
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                                Dispute Open
                              </span>
                            ) : null}
                          </div>

                          <h3 className="mt-2 font-display text-base font-bold text-[var(--pd-ink)]">
                            {getStatusLabel(b.serviceType)} · {b.durationCount}{' '}
                            {b.durationUnit.toLowerCase()}
                          </h3>

                          <p className="mt-1 text-xs text-[var(--pd-ink-muted)]">
                            {b.pickupLocation}
                            {b.destination ? ` → ${b.destination}` : ''}
                          </p>

                          <p className="mt-1 text-xs text-[var(--pd-ink-subtle)]">
                            {formatDateTimeFull(b.startDate)}
                            {b.driverName ? ` · Driver: ${b.driverName}` : ''}
                            {b.vehicleName ? ` · Vehicle: ${b.vehicleName}` : ''}
                          </p>
                        </div>

                        <div className="shrink-0 text-left sm:text-right">
                          <p className="font-mono text-lg font-bold text-[var(--pd-ink)] tabular-nums">
                            {formatNaira(b.totalAmountNgn)}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-2 sm:justify-end">
                            <Link to={`/dashboard/bookings/${b.id}`}>
                              <Button size="sm" variant="outline">
                                View details
                              </Button>
                            </Link>

                            {b.status === 'AWAITING_PAYMENT' ? (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => handlePayNow(b)}
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                <span>Pay {formatNaira(b.totalAmountNgn)}</span>
                              </Button>
                            ) : null}

                            {['PENDING', 'AWAITING_PAYMENT', 'CONFIRMED'].includes(
                              b.status
                            ) ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmCancelId(b.id)}
                              >
                                Cancel
                              </Button>
                            ) : null}

                            {b.status === 'COMPLETED' && !b.hasReview ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setReviewBookingId(b.id)}
                              >
                                <Star className="h-3.5 w-3.5 text-[var(--pd-accent)]" />
                                <span>Leave review</span>
                              </Button>
                            ) : null}

                            {b.disputeStatus !== 'OPEN' &&
                            ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(
                              b.status
                            ) ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setDisputeBookingId(b.id)}
                              >
                                <MessageSquareWarning className="h-3.5 w-3.5" />
                                <span>Report issue</span>
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {confirmCancelId === b.id ? (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
                          <p className="text-xs font-medium text-red-900">
                            Cancel booking {b.bookingCode}? Paid trips trigger a refund entry.
                          </p>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => handleCancel(b.id)}
                            >
                              Confirm cancel
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setConfirmCancelId(null)}
                            >
                              Keep trip
                            </Button>
                          </div>
                        </div>
                      ) : null}

                      {reviewBookingId === b.id ? (
                        <form
                          onSubmit={handleSubmitReview}
                          className="mt-4 space-y-3 border-t border-[var(--pd-border)] pt-4"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[var(--pd-ink)]">
                              Rating:
                            </span>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setRating(n)}
                                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                                  rating >= n
                                    ? 'bg-[var(--pd-accent-soft)] text-[var(--pd-accent)]'
                                    : 'bg-[var(--pd-surface-muted)] text-[var(--pd-ink-subtle)]'
                                }`}
                              >
                                {n} ★
                              </button>
                            ))}
                          </div>
                          <Textarea
                            rows={2}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Share feedback on punctuality, driving, and vehicle condition..."
                            required
                          />
                          <div className="flex gap-2">
                            <Button type="submit" size="sm" variant="primary">
                              Submit review
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setReviewBookingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </form>
                      ) : null}

                      {disputeBookingId === b.id ? (
                        <form
                          onSubmit={handleSubmitDispute}
                          className="mt-4 space-y-3 border-t border-[var(--pd-border)] pt-4"
                        >
                          <Textarea
                            rows={2}
                            value={disputeReason}
                            onChange={(e) => setDisputeReason(e.target.value)}
                            placeholder="Describe the issue for ProDrivers Operations review..."
                            required
                          />
                          <div className="flex gap-2">
                            <Button type="submit" size="sm" variant="danger">
                              Submit report
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setDisputeBookingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </form>
                      ) : null}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )
        ) : tab === 'PAYMENTS' ? (
          payments.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-5 w-5" />}
              title="No payments yet"
              description="Your verified Paystack receipts and Naira (₦) transactions will show up here."
              action={
                <Link to="/book">
                  <Button variant="outline" size="md">
                    Book a trip
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[var(--pd-ink-muted)]">
                  Showing {payments.length} payment record{payments.length === 1 ? '' : 's'}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const stamp = new Date().toISOString().slice(0, 10);
                    downloadCsv(
                      `prodrivers-my-payments-${stamp}.csv`,
                      ['Reference', 'Booking Code', 'Channel', 'Amount (NGN)', 'Status', 'Date'],
                      payments.map((p) => [
                        p.reference,
                        p.bookingCode,
                        p.channel || 'Paystack',
                        p.amountNgn,
                        p.status,
                        p.paidAt || p.createdAt,
                      ])
                    );
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </Button>
              </div>

              <Card className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--pd-border)] bg-[var(--pd-bg)] text-xs font-semibold text-[var(--pd-ink-muted)]">
                    <tr>
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Booking</th>
                      <th className="px-4 py-3">Channel</th>
                      <th className="px-4 py-3 text-right">Amount (₦)</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--pd-border)]">
                    {payments.map((p) => (
                      <tr
                        key={p.id}
                        className="transition-colors hover:bg-[var(--pd-bg)]"
                      >
                        <td className="px-4 py-3 font-mono text-xs text-[var(--pd-ink)]">
                          {p.reference}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          <Link
                            to={`/dashboard/bookings/${p.bookingId}`}
                            className="font-semibold text-[var(--pd-primary)] hover:underline"
                          >
                            {p.bookingCode}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--pd-ink-muted)]">
                          {p.channel || 'Paystack'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-[var(--pd-ink)] tabular-nums">
                          {formatNaira(p.amountNgn)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusText status={p.status} />
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[var(--pd-ink-subtle)] tabular-nums">
                          {formatDateTimeFull(p.paidAt || p.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/dashboard/bookings/${p.bookingId}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pd-primary)] hover:underline"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>View</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>
          )
        ) : tab === 'NOTIFICATIONS' ? (
          <NotificationsPanel />
        ) : (
          <div className="space-y-5">
            {profilePct < 100 ? (
              <Card className="p-4 sm:p-5">
                <p className="text-xs font-semibold text-[var(--pd-accent)]">
                  Profile {profilePct}% complete
                </p>
                <p className="mt-0.5 text-sm font-medium text-[var(--pd-ink)]">
                  Update your{' '}
                  {profileChecks
                    .filter((c) => !c.done)
                    .map((c) => c.label.toLowerCase())
                    .join(', ')}{' '}
                  below for faster Lagos pickups.
                </p>
              </Card>
            ) : null}

            <AccountSettingsPanel />
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
