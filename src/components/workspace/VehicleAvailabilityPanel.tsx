import React, { useMemo, useState } from 'react';
import { CalendarOff, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { BookingRecord, Vehicle } from '../../lib/format';
import { Button, Card, EmptyState, Input, Select, cn } from '../ui';
import { WorkspaceAlert } from './DashboardContent';

export interface VehicleAvailabilityBlock {
  id: number;
  targetType: string;
  targetId: number;
  startDate: string;
  endDate: string;
  reason: string;
  createdAt?: string;
  vehicleName?: string | null;
  plateNumber?: string | null;
}

interface VehicleAvailabilityPanelProps {
  vehicles: Vehicle[];
  bookings: BookingRecord[];
  blocks: VehicleAvailabilityBlock[];
  onChanged: () => Promise<void> | void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const REASON_PRESETS = [
  'Scheduled Maintenance',
  'Routine Inspection',
  'Bodywork / Repairs',
  'Owner Personal Use',
  'Insurance Renewal',
];

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isDateInRange(day: Date, startIso: string, endIso: string): boolean {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
  const t = startOfDay(day).getTime();
  return t >= startOfDay(start).getTime() && t <= startOfDay(end).getTime();
}

export function VehicleAvailabilityPanel({
  vehicles,
  bookings,
  blocks,
  onChanged,
}: VehicleAvailabilityPanelProps) {
  const [selectedVehicleFilter, setSelectedVehicleFilter] = useState<string>('ALL');
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [formVehicleId, setFormVehicleId] = useState<string>(
    vehicles[0] ? String(vehicles[0].id) : ''
  );
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('Scheduled Maintenance');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const effectiveVehicleId =
    formVehicleId && vehicles.some((v) => String(v.id) === formVehicleId)
      ? formVehicleId
      : vehicles[0]
        ? String(vehicles[0].id)
        : '';

  const filteredBlocks = useMemo(() => {
    if (selectedVehicleFilter === 'ALL') return blocks;
    return blocks.filter((bl) => String(bl.targetId) === selectedVehicleFilter);
  }, [blocks, selectedVehicleFilter]);

  const activeBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (!['AWAITING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS'].includes(b.status)) {
        return false;
      }
      if (selectedVehicleFilter === 'ALL') return true;
      return String(b.vehicleId) === selectedVehicleFilter;
    });
  }, [bookings, selectedVehicleFilter]);

  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  }, [viewDate]);

  const todayMs = startOfDay(new Date()).getTime();
  const monthLabel = viewDate.toLocaleDateString('en-NG', {
    month: 'long',
    year: 'numeric',
  });

  function handleDayClick(day: Date) {
    const formatted = toDateInputValue(day);
    if (!startDate || (startDate && endDate)) {
      setStartDate(formatted);
      setEndDate('');
    } else if (formatted < startDate) {
      setEndDate(startDate);
      setStartDate(formatted);
    } else {
      setEndDate(formatted);
    }
    if (selectedVehicleFilter !== 'ALL') {
      setFormVehicleId(selectedVehicleFilter);
    }
  }

  async function handleSaveBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveVehicleId || saving) return;
    setError(null);
    setMessage(null);

    if (!startDate || !endDate) {
      setError('Select both a start date and an end date.');
      return;
    }
    if (endDate <= startDate) {
      setError('End date must be after the start date.');
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/api/owner/availability', {
        method: 'POST',
        body: JSON.stringify({
          vehicleId: Number(effectiveVehicleId),
          startDate,
          endDate,
          reason: reason.trim() || 'Scheduled Maintenance',
        }),
      });
      setStartDate('');
      setEndDate('');
      setMessage('Vehicle blackout window saved and blocked from bookings.');
      await onChanged();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to save blackout dates.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteBlock(blockId: number) {
    if (deletingId !== null) return;
    setError(null);
    setMessage(null);
    setDeletingId(blockId);
    try {
      await apiRequest(`/api/owner/availability/${blockId}`, {
        method: 'DELETE',
      });
      setMessage('Blackout window removed. Dates are now bookable again.');
      await onChanged();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to remove blackout window.'
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (vehicles.length === 0) {
    return (
      <EmptyState
        title="No vehicles to schedule yet"
        description="Register a vehicle in My Vehicles first to manage blackout dates and see rental reservations on the calendar."
      />
    );
  }

  return (
    <div className="space-y-6">
      {message ? <WorkspaceAlert variant="success" message={message} /> : null}
      {error ? <WorkspaceAlert variant="error" message={error} /> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
                Fleet Calendar
              </h2>
              <p className="mt-0.5 text-xs text-[var(--pd-ink-muted)]">
                Click dates to prefill a blackout range. Active rentals and blocked maintenance windows are highlighted.
              </p>
            </div>

            <div className="w-full sm:w-56">
              <Select
                value={selectedVehicleFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedVehicleFilter(val);
                  if (val !== 'ALL') setFormVehicleId(val);
                }}
                aria-label="Filter calendar by vehicle"
              >
                <option value="ALL">All Vehicles ({vehicles.length})</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.year} {v.make} {v.model} ({v.plateNumber})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-b border-[var(--pd-border)] pb-3">
            <h3 className="font-display text-base font-semibold text-[var(--pd-ink)]">
              {monthLabel}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setViewDate(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                aria-label="Previous month"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink-muted)] transition-colors hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="cursor-pointer rounded-lg border border-[var(--pd-border)] bg-[var(--pd-surface)] px-2.5 py-1 text-xs font-medium text-[var(--pd-ink-muted)] transition-colors hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() =>
                  setViewDate(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                aria-label="Next month"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink-muted)] transition-colors hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--pd-ink-subtle)]"
              >
                {wd}
              </div>
            ))}

            {calendarDays.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="h-14 sm:h-16" />;
              }

              const dayValue = toDateInputValue(day);
              const isToday = day.getTime() === todayMs;
              const isSelectedStart = dayValue === startDate;
              const isSelectedEnd = dayValue === endDate;
              const isInSelectedRange =
                Boolean(startDate && endDate) &&
                dayValue >= startDate &&
                dayValue <= endDate;

              const dayBlocks = filteredBlocks.filter((bl) =>
                isDateInRange(day, bl.startDate, bl.endDate)
              );
              const dayBookings = activeBookings.filter((b) =>
                isDateInRange(day, b.startDate, b.endDate)
              );
              const hasBlock = dayBlocks.length > 0;
              const hasBooking = dayBookings.length > 0;

              return (
                <button
                  key={dayValue}
                  type="button"
                  onClick={() => handleDayClick(day)}
                  title={[
                    ...dayBookings.map((b) => `Booked: ${b.bookingCode}`),
                    ...dayBlocks.map((bl) => `Blocked: ${bl.reason}`),
                  ].join(' · ') || 'Available — click to select'}
                  className={cn(
                    'flex h-14 cursor-pointer flex-col items-start justify-between rounded-lg border p-1.5 text-left transition-colors sm:h-16 sm:p-2',
                    isSelectedStart || isSelectedEnd
                      ? 'border-[var(--pd-primary)] bg-[var(--pd-primary)] text-white'
                      : isInSelectedRange
                        ? 'border-[var(--pd-primary)]/40 bg-[var(--pd-primary-soft)] text-[var(--pd-ink)]'
                        : hasBooking
                          ? 'border-[var(--pd-primary)]/30 bg-[var(--pd-primary-soft)]/50 text-[var(--pd-ink)]'
                          : hasBlock
                            ? 'border-amber-200 bg-amber-50 text-[var(--pd-ink)]'
                            : 'border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink)] hover:bg-[var(--pd-surface-muted)]'
                  )}
                >
                  <span
                    className={cn(
                      'font-mono text-xs tabular-nums',
                      isToday && !isSelectedStart && !isSelectedEnd
                        ? 'font-bold text-[var(--pd-primary)] underline'
                        : 'font-medium'
                    )}
                  >
                    {day.getDate()}
                  </span>
                  <div className="flex w-full flex-col gap-0.5 overflow-hidden">
                    {hasBooking ? (
                      <span
                        className={cn(
                          'truncate text-[9px] font-semibold uppercase leading-tight',
                          isSelectedStart || isSelectedEnd
                            ? 'text-white/90'
                            : 'text-[var(--pd-primary)]'
                        )}
                      >
                        {dayBookings.length === 1
                          ? 'Booked'
                          : `${dayBookings.length} Booked`}
                      </span>
                    ) : null}
                    {hasBlock ? (
                      <span
                        className={cn(
                          'truncate text-[9px] font-semibold uppercase leading-tight',
                          isSelectedStart || isSelectedEnd
                            ? 'text-white/90'
                            : 'text-amber-700'
                        )}
                      >
                        {dayBlocks.length === 1
                          ? 'Blocked'
                          : `${dayBlocks.length} Blocked`}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--pd-border)] pt-3 text-xs text-[var(--pd-ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-[var(--pd-primary)]/30 bg-[var(--pd-primary-soft)]/50" />
              Booked rental
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-amber-200 bg-amber-50" />
              Blackout / maintenance
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-[var(--pd-primary)] bg-[var(--pd-primary)]" />
              Selected date range
            </span>
          </div>
        </Card>

        <Card className="h-fit p-6 lg:col-span-4">
          <div className="flex items-center gap-2">
            <CalendarOff className="h-4 w-4 text-[var(--pd-primary)]" />
            <h2 className="font-display text-base font-semibold text-[var(--pd-ink)]">
              Add Blackout Window
            </h2>
          </div>
          <p className="mt-1 text-xs text-[var(--pd-ink-muted)]">
            Prevent customer bookings while a vehicle is undergoing maintenance, inspection, or private use.
          </p>

          <form onSubmit={handleSaveBlock} className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="avail-vehicle"
                className="mb-1 block text-xs font-medium text-[var(--pd-ink-muted)]"
              >
                Vehicle
              </label>
              <Select
                id="avail-vehicle"
                value={effectiveVehicleId}
                onChange={(e) => setFormVehicleId(e.target.value)}
                required
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.year} {v.make} {v.model} ({v.plateNumber})
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="avail-start"
                  className="mb-1 block text-xs font-medium text-[var(--pd-ink-muted)]"
                >
                  Start Date
                </label>
                <Input
                  id="avail-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="avail-end"
                  className="mb-1 block text-xs font-medium text-[var(--pd-ink-muted)]"
                >
                  End Date
                </label>
                <Input
                  id="avail-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="avail-reason"
                className="mb-1 block text-xs font-medium text-[var(--pd-ink-muted)]"
              >
                Reason
              </label>
              <Input
                id="avail-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Scheduled Maintenance"
                required
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {REASON_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReason(preset)}
                    className={cn(
                      'cursor-pointer rounded-md border px-2 py-0.5 text-[11px] transition-colors',
                      reason === preset
                        ? 'border-[var(--pd-primary)] bg-[var(--pd-primary-soft)] font-semibold text-[var(--pd-primary)]'
                        : 'border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink-muted)] hover:text-[var(--pd-ink)]'
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={saving}
              className="w-full"
            >
              {saving ? 'Saving...' : 'Block Selected Dates'}
            </Button>
          </form>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[var(--pd-ink)]">
            Scheduled Blackout Windows ({filteredBlocks.length})
          </h2>
          {selectedVehicleFilter !== 'ALL' ? (
            <button
              type="button"
              onClick={() => setSelectedVehicleFilter('ALL')}
              className="cursor-pointer text-xs font-semibold text-[var(--pd-primary)] hover:underline"
            >
              Show all vehicles
            </button>
          ) : null}
        </div>

        {filteredBlocks.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No blackout windows scheduled"
              description="All approved, available vehicles are open for customer bookings outside existing reservations."
            />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[var(--pd-border)]">
            {filteredBlocks.map((bl) => {
              const v = vehicles.find((item) => item.id === bl.targetId);
              const vehicleLabel =
                bl.vehicleName || (v ? `${v.year} ${v.make} ${v.model}` : `Vehicle #${bl.targetId}`);
              const plate = bl.plateNumber || v?.plateNumber;
              return (
                <div
                  key={bl.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[var(--pd-ink)]">
                      {vehicleLabel}
                      {plate ? (
                        <span className="ml-2 font-mono font-normal text-[var(--pd-ink-subtle)]">
                          {plate}
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 font-mono text-[var(--pd-ink-muted)] tabular-nums">
                      {new Date(bl.startDate).toLocaleDateString('en-NG')} –{' '}
                      {new Date(bl.endDate).toLocaleDateString('en-NG')}
                    </p>
                    <p className="mt-0.5 text-[var(--pd-ink-subtle)]">{bl.reason}</p>
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={deletingId === bl.id}
                    onClick={() => handleDeleteBlock(bl.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    <span className="text-red-700">
                      {deletingId === bl.id ? 'Removing...' : 'Remove'}
                    </span>
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
