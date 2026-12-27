import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { downloadCsv } from '../../lib/export';
import { formatDateTimeFull, formatNaira, getStatusLabel } from '../../lib/format';
import { Button, Card, EmptyState, Input, StatusText, cn } from '../ui';
import { MetricCard, WorkspaceAlert, WorkspaceSkeleton } from './DashboardContent';

interface AdminPaymentRow {
  id: number;
  bookingId: number;
  bookingCode: string | null;
  customerName: string | null;
  customerEmail: string | null;
  bookingStatus: string | null;
  reference: string;
  provider: string;
  amountNgn: number;
  currency: string;
  status: string;
  channel: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface AdminTransactionRow {
  id: number;
  paymentId: number | null;
  bookingId: number;
  bookingCode: string | null;
  userId: number;
  userFullName: string | null;
  userEmail: string | null;
  type: string;
  amountNgn: number;
  status: string;
  reference: string;
  description: string;
  createdAt: string;
}

interface AdminPaymentsLedgerResponse {
  summary: {
    totalPaidNgn: number;
    totalRefundedNgn: number;
    totalCommissionNgn: number;
    pendingPaymentsCount: number;
  };
  payments: AdminPaymentRow[];
  transactions: AdminTransactionRow[];
}

export function AdminPaymentsLedgerPanel() {
  const [data, setData] = useState<AdminPaymentsLedgerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'PAYMENTS' | 'TRANSACTIONS'>('PAYMENTS');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const loadLedger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminPaymentsLedgerResponse>('/api/admin/payments');
      setData(res);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load payments ledger.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  const filteredPayments = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.payments.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.reference.toLowerCase().includes(q) ||
        (p.bookingCode || '').toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.customerEmail || '').toLowerCase().includes(q)
      );
    });
  }, [data, statusFilter, query]);

  const filteredTransactions = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.transactions.filter((t) => {
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (!q) return true;
      return (
        t.reference.toLowerCase().includes(q) ||
        (t.bookingCode || '').toLowerCase().includes(q) ||
        (t.userFullName || '').toLowerCase().includes(q) ||
        (t.userEmail || '').toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [data, typeFilter, query]);

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (view === 'PAYMENTS') {
      downloadCsv(
        `prodrivers-payments-${stamp}.csv`,
        ['Reference', 'Booking Code', 'Customer', 'Email', 'Channel', 'Amount (NGN)', 'Status', 'Timestamp'],
        filteredPayments.map((p) => [
          p.reference,
          p.bookingCode || `#${p.bookingId}`,
          p.customerName || 'Customer',
          p.customerEmail || '',
          p.channel || p.provider,
          p.amountNgn,
          p.status,
          p.paidAt || p.createdAt,
        ])
      );
      return;
    }

    downloadCsv(
      `prodrivers-ledger-transactions-${stamp}.csv`,
      ['Reference', 'Type', 'Booking Code', 'Account', 'Email', 'Description', 'Amount (NGN)', 'Status', 'Date'],
      filteredTransactions.map((t) => [
        t.reference,
        t.type,
        t.bookingCode || `#${t.bookingId}`,
        t.userFullName || `User #${t.userId}`,
        t.userEmail || '',
        t.description,
        t.amountNgn,
        t.status,
        t.createdAt,
      ])
    );
  };

  if (loading) {
    return <WorkspaceSkeleton rows={5} />;
  }

  if (error || !data) {
    return (
      <WorkspaceAlert
        variant="error"
        message={error || 'Unable to load payments ledger.'}
        onRetry={loadLedger}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          label="Total Verified Paid"
          value={formatNaira(data.summary.totalPaidNgn)}
        />
        <MetricCard
          label="Platform Commission"
          value={formatNaira(data.summary.totalCommissionNgn)}
        />
        <MetricCard
          label="Total Refunded"
          value={formatNaira(data.summary.totalRefundedNgn)}
        />
        <MetricCard
          label="Pending Payments"
          value={data.summary.pendingPaymentsCount}
        />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--pd-border)] bg-[var(--pd-bg)] p-1">
            <button
              type="button"
              onClick={() => setView('PAYMENTS')}
              className={cn(
                'cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                view === 'PAYMENTS'
                  ? 'bg-[var(--pd-primary)] text-white'
                  : 'text-[var(--pd-ink-muted)] hover:bg-[var(--pd-surface)] hover:text-[var(--pd-ink)]'
              )}
            >
              Paystack Payments ({data.payments.length})
            </button>
            <button
              type="button"
              onClick={() => setView('TRANSACTIONS')}
              className={cn(
                'cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                view === 'TRANSACTIONS'
                  ? 'bg-[var(--pd-primary)] text-white'
                  : 'text-[var(--pd-ink-muted)] hover:bg-[var(--pd-surface)] hover:text-[var(--pd-ink)]'
              )}
            >
              Ledger Transactions ({data.transactions.length})
            </button>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pd-ink-subtle)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search reference, booking, or user..."
                className="pl-9"
                aria-label="Search payments ledger"
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={
                view === 'PAYMENTS'
                  ? filteredPayments.length === 0
                  : filteredTransactions.length === 0
              }
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </Button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {view === 'PAYMENTS'
            ? ['ALL', 'PAID', 'PENDING', 'FAILED', 'REFUNDED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    'cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                    statusFilter === st
                      ? 'border-[var(--pd-primary)] bg-[var(--pd-primary-soft)] font-semibold text-[var(--pd-primary)]'
                      : 'border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink-muted)] hover:text-[var(--pd-ink)]'
                  )}
                >
                  {st === 'ALL' ? 'All statuses' : getStatusLabel(st)}
                </button>
              ))
            : [
                'ALL',
                'CUSTOMER_PAYMENT',
                'PLATFORM_COMMISSION',
                'DRIVER_PAYOUT',
                'OWNER_PAYOUT',
                'REFUND',
              ].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={cn(
                    'cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                    typeFilter === type
                      ? 'border-[var(--pd-primary)] bg-[var(--pd-primary-soft)] font-semibold text-[var(--pd-primary)]'
                      : 'border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink-muted)] hover:text-[var(--pd-ink)]'
                  )}
                >
                  {type === 'ALL' ? 'All types' : getStatusLabel(type)}
                </button>
              ))}
        </div>
      </Card>

      {view === 'PAYMENTS' ? (
        filteredPayments.length === 0 ? (
          <EmptyState
            title="No payments match this filter"
            description="Verified Paystack payments and pending checkouts appear here."
          />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--pd-border)] bg-[var(--pd-bg)] text-xs font-semibold text-[var(--pd-ink-muted)]">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pd-border)]">
                {filteredPayments.map((p) => (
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
                        {p.bookingCode || `#${p.bookingId}`}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--pd-ink)]">
                      <div>{p.customerName || 'Customer'}</div>
                      {p.customerEmail ? (
                        <div className="text-[11px] text-[var(--pd-ink-subtle)]">
                          {p.customerEmail}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs uppercase text-[var(--pd-ink-muted)]">
                      {p.channel || p.provider}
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
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      ) : filteredTransactions.length === 0 ? (
        <EmptyState
          title="No ledger transactions match this filter"
          description="Customer payments, commissions, payouts, and refunds are logged here."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--pd-border)] bg-[var(--pd-bg)] text-xs font-semibold text-[var(--pd-ink-muted)]">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pd-border)]">
              {filteredTransactions.map((t) => (
                <tr
                  key={t.id}
                  className="transition-colors hover:bg-[var(--pd-bg)]"
                >
                  <td className="px-4 py-3 font-mono text-xs font-medium text-[var(--pd-ink)]">
                    {getStatusLabel(t.type)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link
                      to={`/dashboard/bookings/${t.bookingId}`}
                      className="font-semibold text-[var(--pd-primary)] hover:underline"
                    >
                      {t.bookingCode || `#${t.bookingId}`}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--pd-ink)]">
                    <div>{t.userFullName || `User #${t.userId}`}</div>
                    {t.userEmail ? (
                      <div className="text-[11px] text-[var(--pd-ink-subtle)]">
                        {t.userEmail}
                      </div>
                    ) : null}
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-[var(--pd-ink-muted)]">
                    <div>{t.description}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--pd-ink-subtle)]">
                      {t.reference}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-[var(--pd-ink)] tabular-nums">
                    {formatNaira(t.amountNgn)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={t.status} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--pd-ink-subtle)] tabular-nums">
                    {formatDateTimeFull(t.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
