import React from 'react';
import { Printer, X } from 'lucide-react';
import {
  formatDateTimeFull,
  formatNaira,
  getStatusLabel,
  type BookingRecord,
} from '../../lib/format';
import { ProDriversLogo } from '../ProDriversLogo';
import { Button, StatusText } from '../ui';

export interface ReceiptPaymentItem {
  id: number;
  reference: string;
  provider: string;
  amountNgn: number;
  currency: string;
  status: string;
  channel: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface BookingReceiptProps {
  booking: BookingRecord;
  driver: {
    fullName: string;
    location: string;
  } | null;
  vehicle: {
    year: number;
    make: string;
    model: string;
    plateNumber: string;
  } | null;
  payments: ReceiptPaymentItem[];
  onClose?: () => void;
}

function isSettledStatus(status: string): boolean {
  return ['PAID', 'SUCCESS', 'VERIFIED', 'COMPLETED'].includes(
    status.toUpperCase()
  );
}

export function BookingReceiptContent({
  booking,
  driver,
  vehicle,
  payments,
}: Omit<BookingReceiptProps, 'onClose'>) {
  const settledPayment = payments.find((p) => isSettledStatus(p.status));
  const documentTitle = settledPayment
    ? 'Official Payment Receipt'
    : 'Booking Statement';

  return (
    <div className="bg-[var(--pd-surface)] p-6 text-[var(--pd-ink)] sm:p-8 print:p-0">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--pd-border-strong)] pb-6">
        <div>
          <ProDriversLogo />
          <p className="mt-2 text-xs text-[var(--pd-ink-muted)]">
            Verified Chauffeur & Fleet Marketplace · Lagos, Nigeria
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pd-primary)]">
            {documentTitle}
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-[var(--pd-ink)]">
            {booking.bookingCode}
          </p>
          <p className="mt-0.5 text-xs text-[var(--pd-ink-muted)]">
            Issued {formatDateTimeFull(settledPayment?.paidAt || booking.createdAt)}
          </p>
        </div>
      </div>

      {/* Key Summary */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="space-y-1.5 text-xs">
          <p className="font-semibold uppercase tracking-[0.06em] text-[var(--pd-ink-subtle)]">
            Billed To
          </p>
          <p className="text-sm font-semibold text-[var(--pd-ink)]">
            {booking.customerName}
          </p>
          {booking.customerEmail ? (
            <p className="text-[var(--pd-ink-muted)]">{booking.customerEmail}</p>
          ) : null}
          <p className="font-mono text-[var(--pd-ink-muted)]">
            {booking.customerPhone}
          </p>
        </div>

        <div className="space-y-1.5 text-xs sm:text-right">
          <p className="font-semibold uppercase tracking-[0.06em] text-[var(--pd-ink-subtle)]">
            Trip Summary
          </p>
          <p className="text-sm font-semibold text-[var(--pd-ink)]">
            {getStatusLabel(booking.serviceType)} ·{' '}
            {getStatusLabel(booking.rentalOption)}
          </p>
          <p className="text-[var(--pd-ink-muted)]">
            {booking.pickupLocation}
            {booking.destination ? ` → ${booking.destination}` : ''}
          </p>
          <p className="font-mono text-[var(--pd-ink-muted)] tabular-nums">
            {formatDateTimeFull(booking.startDate)} →{' '}
            {formatDateTimeFull(booking.endDate)}
          </p>
          <div className="pt-1">
            <StatusText status={settledPayment ? settledPayment.status : booking.status} />
          </div>
        </div>
      </div>

      {/* Assigned Resources */}
      {(driver || vehicle) ? (
        <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-[var(--pd-border)] bg-[var(--pd-bg)] p-4 text-xs sm:grid-cols-2">
          {driver ? (
            <div>
              <p className="font-semibold text-[var(--pd-ink-subtle)]">
                Assigned Driver
              </p>
              <p className="mt-1 font-medium text-[var(--pd-ink)]">
                {driver.fullName}
              </p>
              <p className="text-[var(--pd-ink-muted)]">{driver.location}</p>
            </div>
          ) : null}
          {vehicle ? (
            <div>
              <p className="font-semibold text-[var(--pd-ink-subtle)]">
                Assigned Vehicle
              </p>
              <p className="mt-1 font-medium text-[var(--pd-ink)]">
                {vehicle.year} {vehicle.make} {vehicle.model}
              </p>
              <p className="font-mono text-[var(--pd-ink-muted)]">
                {vehicle.plateNumber}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Fare Breakdown */}
      <div className="mt-6 border-t border-[var(--pd-border)] pt-5">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--pd-ink-subtle)]">
          Fare Breakdown
        </p>
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--pd-ink-muted)]">
              Base Fare ({booking.durationCount} {booking.durationUnit.toLowerCase()})
            </span>
            <span className="font-mono text-[var(--pd-ink)] tabular-nums">
              {formatNaira(booking.subtotalNgn)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--pd-ink-muted)]">
              Platform Service Fee
            </span>
            <span className="font-mono text-[var(--pd-ink)] tabular-nums">
              {formatNaira(booking.platformFeeNgn)}
            </span>
          </div>
          <div className="flex justify-between border-t border-[var(--pd-border-strong)] pt-3 text-base font-bold text-[var(--pd-ink)]">
            <span>Total ({settledPayment ? 'Paid' : 'Due'})</span>
            <span className="font-mono tabular-nums">
              {formatNaira(booking.totalAmountNgn)}
            </span>
          </div>
        </div>
      </div>

      {/* Payment References */}
      <div className="mt-6 border-t border-[var(--pd-border)] pt-5">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--pd-ink-subtle)]">
          Payment Records
        </p>
        {payments.length === 0 ? (
          <p className="mt-2 text-xs text-[var(--pd-ink-muted)]">
            No payment attempts have been recorded yet for this booking.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--pd-border)] text-[var(--pd-ink-muted)]">
                <tr>
                  <th className="py-2 pr-3 font-medium">Reference</th>
                  <th className="py-2 pr-3 font-medium">Channel</th>
                  <th className="py-2 pr-3 text-right font-medium">Amount</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pd-border)]">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-3 font-mono text-[var(--pd-ink)]">
                      {p.reference}
                    </td>
                    <td className="py-2 pr-3 uppercase text-[var(--pd-ink-muted)]">
                      {p.channel || p.provider}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono font-medium text-[var(--pd-ink)] tabular-nums">
                      {formatNaira(p.amountNgn)}
                    </td>
                    <td className="py-2 pr-3">
                      <StatusText status={p.status} />
                    </td>
                    <td className="py-2 font-mono text-[var(--pd-ink-muted)] tabular-nums">
                      {formatDateTimeFull(p.paidAt || p.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-8 border-t border-[var(--pd-border)] pt-4 text-center text-[11px] text-[var(--pd-ink-subtle)]">
        Generated by ProDriversNG · All amounts are denominated in Nigerian Naira (₦).
      </div>
    </div>
  );
}

export function BookingReceiptModal({
  onClose,
  ...rest
}: BookingReceiptProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--pd-ink)]/50 p-4 backdrop-blur-[2px] print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt for booking ${rest.booking.bookingCode}`}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--pd-border)] bg-[var(--pd-surface)] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--pd-border)] bg-[var(--pd-bg)] px-5 py-3">
          <p className="text-sm font-semibold text-[var(--pd-ink)]">
            Receipt Preview · {rest.booking.bookingCode}
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </Button>
            {onClose ? (
              <Button
                size="sm"
                variant="outline"
                onClick={onClose}
                aria-label="Close receipt preview"
              >
                <X className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Close</span>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="overflow-y-auto">
          <BookingReceiptContent {...rest} />
        </div>
      </div>
    </div>
  );
}
