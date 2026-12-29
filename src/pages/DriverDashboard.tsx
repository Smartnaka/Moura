import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  Download,
  FileCheck2,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AccountSettingsPanel } from '../components/AccountSettingsPanel';
import { DashboardShell } from '../components/DashboardShell';
import { DocumentPreviewModal } from '../components/DocumentPreviewModal';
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
  SafeImage,
  Select,
  StatusText,
  Textarea,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { getWorkspaceLabel, parseTabParam } from '../lib/routes';
import { apiRequest } from '../lib/api';
import { downloadCsv } from '../lib/export';
import {
  formatDateTimeFull,
  formatNaira,
  getStatusLabel,
  LAGOS_LOCATIONS,
  type BookingRecord,
  type DriverProfile,
} from '../lib/format';
import {
  AVATAR_PRESETS,
  readDocumentFileAsDataUrl,
  readImageFileAsDataUrl,
} from '../lib/media';

interface DriverDoc {
  id: number;
  driverId?: number;
  docType: string;
  maskedDocumentNumber: string;
  hasFile: boolean;
  status: string;
  verifiedAt?: string | null;
  createdAt: string;
}

interface AvailabilityBlock {
  id: number;
  startDate: string;
  endDate: string;
  reason: string;
}

interface DriverLedgerItem {
  bookingId: number;
  bookingCode: string;
  serviceType: string;
  status: string;
  reference: string;
  amountNgn: number;
  description: string;
  createdAt: string;
}

type DriverTab =
  | 'OVERVIEW'
  | 'JOBS'
  | 'AVAILABILITY'
  | 'EARNINGS'
  | 'PROFILE'
  | 'NOTIFICATIONS'
  | 'SETTINGS';

const REQUIRED_DRIVER_DOC_TYPES = [
  'DRIVERS_LICENSE',
  'LASDRI_CERT',
  'NIN_ID',
] as const;

const DRIVER_CATEGORIES = [
  'Executive Chauffeur',
  'Corporate Fleet',
  'Airport Protocol',
  'Intercity Travel',
  'Family & School Runs',
];

const DRIVER_TABS = [
  'OVERVIEW',
  'JOBS',
  'AVAILABILITY',
  'EARNINGS',
  'PROFILE',
  'NOTIFICATIONS',
  'SETTINGS',
] as const;

export function DriverDashboard() {
  const { user, refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseTabParam(searchParams.get('tab'), DRIVER_TABS, 'OVERVIEW');
  const setTab = useCallback(
    (nextTab: DriverTab) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextTab === 'OVERVIEW') {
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
  const [jobFilter, setJobFilter] = useState<'ALL' | 'PENDING' | 'UPCOMING' | 'COMPLETED'>('ALL');

  const [profile, setProfile] = useState<(DriverProfile & { phone?: string | null }) | null>(null);
  const [documents, setDocuments] = useState<DriverDoc[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([]);
  const [completedEarningsNgn, setCompletedEarningsNgn] = useState(0);
  const [pendingEarningsNgn, setPendingEarningsNgn] = useState(0);
  const [completedJobsCount, setCompletedJobsCount] = useState(0);
  const [earningsLedger, setEarningsLedger] = useState<DriverLedgerItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Editable Profile State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [yearsExperience, setYearsExperience] = useState(3);
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState(LAGOS_LOCATIONS[0]);
  const [availabilityStatus, setAvailabilityStatus] = useState('AVAILABLE');
  const [categories, setCategories] = useState<string[]>([]);
  const [languagesInput, setLanguagesInput] = useState('');
  const [hourlyRateNgn, setHourlyRateNgn] = useState(4000);
  const [dailyRateNgn, setDailyRateNgn] = useState(25000);
  const [weeklyRateNgn, setWeeklyRateNgn] = useState(145000);
  const [monthlyRateNgn, setMonthlyRateNgn] = useState(500000);

  // Verification Docs
  const [docType, setDocType] = useState('LASDRI_CERT');
  const [docNumber, setDocNumber] = useState('');
  const [docFileUrl, setDocFileUrl] = useState('');
  const [previewDoc, setPreviewDoc] = useState<DriverDoc | null>(null);

  // Availability Block Form
  const [blockStart, setBlockStart] = useState('');
  const [blockEnd, setBlockEnd] = useState('');
  const [blockReason, setBlockReason] = useState('Personal Leave');

  const loadDriver = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        profile: DriverProfile & { phone?: string | null };
        documents: DriverDoc[];
        bookings: BookingRecord[];
        availabilityBlocks: AvailabilityBlock[];
        completedEarningsNgn: number;
        pendingEarningsNgn: number;
        completedJobsCount: number;
        earningsLedger: DriverLedgerItem[];
      }>('/api/driver/me');

      setProfile(res.profile);
      setDocuments(res.documents);
      setBookings(res.bookings);
      setBlocks(res.availabilityBlocks);
      setCompletedEarningsNgn(res.completedEarningsNgn || 0);
      setPendingEarningsNgn(res.pendingEarningsNgn || 0);
      setCompletedJobsCount(res.completedJobsCount || 0);
      setEarningsLedger(res.earningsLedger || []);

      setFullName(res.profile.fullName);
      setPhone(res.profile.phone || user?.phone || '');
      setPhotoUrl(res.profile.photoUrl);
      setYearsExperience(res.profile.yearsExperience);
      setBio(res.profile.bio);
      setLocation(res.profile.location);
      setAvailabilityStatus(res.profile.availabilityStatus);
      setCategories(res.profile.categories || []);
      setLanguagesInput((res.profile.languages || []).join(', '));
      setHourlyRateNgn(res.profile.hourlyRateNgn);
      setDailyRateNgn(res.profile.dailyRateNgn);
      setWeeklyRateNgn(res.profile.weeklyRateNgn);
      setMonthlyRateNgn(res.profile.monthlyRateNgn);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load driver dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, [user?.phone]);

  useEffect(() => {
    loadDriver();
  }, [loadDriver]);

  async function handleQuickAvailability(nextStatus: string) {
    setError(null);
    const previousStatus = availabilityStatus;
    setAvailabilityStatus(nextStatus);
    try {
      await apiRequest('/api/driver/profile', {
        method: 'PATCH',
        body: JSON.stringify({ availabilityStatus: nextStatus }),
      });
      setMessage(`Availability status updated to ${getStatusLabel(nextStatus)}.`);
      loadDriver();
    } catch (err: unknown) {
      setAvailabilityStatus(previousStatus);
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/driver/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          photoUrl: photoUrl.trim() || undefined,
          yearsExperience,
          bio,
          location,
          availabilityStatus,
          categories,
          languages: languagesInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          hourlyRateNgn,
          dailyRateNgn,
          weeklyRateNgn,
          monthlyRateNgn,
        }),
      });
      await refreshUser();
      setMessage('Driver profile, qualifications, and Naira rates saved.');
      loadDriver();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleUploadDocument(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/driver/documents', {
        method: 'POST',
        body: JSON.stringify({
          docType,
          documentNumber: docNumber.trim(),
          fileUrl: docFileUrl || undefined,
        }),
      });
      setDocNumber('');
      setDocFileUrl('');
      setMessage('Verification document submitted for admin review.');
      loadDriver();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Document upload failed.');
    }
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/driver/availability', {
        method: 'POST',
        body: JSON.stringify({
          startDate: blockStart,
          // The date picker is inclusive; the API stores end-exclusive windows.
          endDate: (() => {
            const exclusiveEnd = new Date(`${blockEnd}T00:00:00.000Z`);
            exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
            return exclusiveEnd.toISOString();
          })(),
          reason: blockReason,
        }),
      });
      setBlockStart('');
      setBlockEnd('');
      setMessage('Unavailability window saved.');
      loadDriver();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to block dates.');
    }
  }

  async function handleDeleteBlock(blockId: number) {
    setError(null);
    try {
      await apiRequest(`/api/driver/availability/${blockId}`, {
        method: 'DELETE',
      });
      setMessage('Availability block removed.');
      loadDriver();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to remove block.');
    }
  }

  async function handleDecision(bookingId: number, decision: 'ACCEPTED' | 'REJECTED') {
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/driver/bookings/${bookingId}/decision`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setMessage(`Booking ${decision.toLowerCase()}.`);
      loadDriver();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    }
  }

  async function handleStatusTransition(
    bookingId: number,
    status: 'IN_PROGRESS' | 'COMPLETED'
  ) {
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/driver/bookings/${bookingId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      setMessage(`Trip marked ${getStatusLabel(status).toLowerCase()}.`);
      loadDriver();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  }

  const pendingRequests = bookings.filter(
    (b) => b.driverDecision === 'PENDING' && !['CANCELLED', 'REFUNDED'].includes(b.status)
  );
  const upcomingAssignments = bookings.filter((b) =>
    ['CONFIRMED', 'IN_PROGRESS'].includes(b.status)
  );
  const pastJobs = bookings.filter((b) =>
    ['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(b.status)
  );

  const filteredJobs = bookings.filter((b) => {
    if (jobFilter === 'PENDING') {
      return b.driverDecision === 'PENDING' && !['CANCELLED', 'REFUNDED'].includes(b.status);
    }
    if (jobFilter === 'UPCOMING') {
      return ['CONFIRMED', 'IN_PROGRESS', 'AWAITING_PAYMENT'].includes(b.status);
    }
    if (jobFilter === 'COMPLETED') {
      return ['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(b.status);
    }
    return true;
  });

  const submittedRequiredDocs = new Set(documents.map((doc) => doc.docType));
  const missingRequiredDocs = REQUIRED_DRIVER_DOC_TYPES.filter(
    (type) => !submittedRequiredDocs.has(type)
  );
  const completionSteps = [
    Boolean(profile?.photoUrl),
    Boolean(profile?.phone && profile.phone.length > 5),
    Boolean(profile?.bio && profile.bio.length > 20),
    missingRequiredDocs.length === 0,
    profile?.verificationStatus === 'VERIFIED',
  ];
  const completionPct = Math.round(
    (completionSteps.filter(Boolean).length / completionSteps.length) * 100
  );

  const navItems = buildRoleNavItems('DRIVER', {
    JOBS: pendingRequests.length > 0 ? pendingRequests.length : undefined,
  });

  return (
    <DashboardShell
      workspaceLabel={getWorkspaceLabel('DRIVER')}
      sectionLabel={getRoleSectionLabel('DRIVER', tab)}
      title={`Driver Console · ${profile?.fullName || user?.fullName || ''}`}
      subtitle="Manage assignments, availability, verification documents, and payout records."
      navItems={navItems}
      activeNav={tab}
      onNavChange={(id) => setTab(id as DriverTab)}
      primaryAction={
        <div className="flex items-center gap-2">
          <Select
            aria-label="Driver availability status"
            value={availabilityStatus}
            onChange={(e) => handleQuickAvailability(e.target.value)}
            className="h-9 w-36 bg-[var(--pd-surface)] py-1.5 text-xs"
          >
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
            <option value="OFFLINE">Offline</option>
          </Select>
        </div>
      }
    >
      {message ? <WorkspaceAlert variant="success" message={message} /> : null}
      {error ? (
        <WorkspaceAlert variant="error" message={error} onRetry={loadDriver} />
      ) : null}

      {loading ? (
        <WorkspaceSkeleton rows={4} />
      ) : tab === 'OVERVIEW' ? (
        <div className="space-y-6">
          {/* Verification Status Banner */}
          {profile?.verificationStatus !== 'VERIFIED' ? (
            <Card className="border-amber-200 bg-amber-50/70 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-sm font-semibold text-[var(--pd-ink)]">
                        Verification Status:
                      </p>
                      <StatusText status={profile?.verificationStatus || 'PENDING'} />
                    </div>
                    <p className="mt-1 text-xs text-[var(--pd-ink-muted)]">
                      Submit your FRSC Driver’s Licence, LASDRI certificate, and NIN. Only verified drivers appear in public marketplace search and can accept confirmed bookings.
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setTab('PROFILE')}
                >
                  Manage Documents
                </Button>
              </div>
            </Card>
          ) : null}

          {/* Profile Completion + Status */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--pd-ink-muted)]">
                  Driver Readiness · <span className="font-mono tabular-nums">{completionPct}%</span>
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <StatusText status={profile?.verificationStatus || 'PENDING'} />
                  <span className="text-xs text-[var(--pd-ink-subtle)]">·</span>
                  <StatusText status={availabilityStatus} />
                  <span className="text-xs text-[var(--pd-ink-subtle)]">·</span>
                  <span className="text-xs text-[var(--pd-ink-muted)]">{profile?.location}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {['AVAILABLE', 'BUSY', 'OFFLINE'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleQuickAvailability(st)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      availabilityStatus === st
                        ? 'bg-[var(--pd-primary)] text-white'
                        : 'bg-[var(--pd-surface-muted)] text-[var(--pd-ink-muted)] hover:text-[var(--pd-ink)]'
                    }`}
                  >
                    {getStatusLabel(st)}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <MetricCard
              label="Settled Payouts"
              value={formatNaira(completedEarningsNgn)}
            />
            <MetricCard
              label="Pending Payouts"
              value={formatNaira(pendingEarningsNgn)}
            />
            <MetricCard label="Completed Jobs" value={completedJobsCount} />
            <MetricCard
              label="Upcoming Assignments"
              value={upcomingAssignments.length}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--pd-ink)]">
                  Upcoming & Pending Assignments
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('JOBS')}
                  className="cursor-pointer text-xs font-semibold text-[var(--pd-primary)] hover:underline"
                >
                  Open Jobs
                </button>
              </div>
              {upcomingAssignments.length === 0 && pendingRequests.length === 0 ? (
                <p className="mt-4 text-xs text-[var(--pd-ink-muted)]">
                  No upcoming assignments yet. Keep your availability set to Available.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[var(--pd-border)]">
                  {[...pendingRequests, ...upcomingAssignments]
                    .slice(0, 4)
                    .map((b) => (
                      <div
                        key={b.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/dashboard/bookings/${b.id}`}
                              className="font-mono text-xs font-semibold text-[var(--pd-ink)] hover:text-[var(--pd-primary)]"
                            >
                              {b.bookingCode}
                            </Link>
                            <StatusText status={b.status} />
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--pd-ink-muted)]">
                            {b.customerName} · {b.pickupLocation}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--pd-ink-subtle)] tabular-nums">
                            {formatDateTimeFull(b.startDate)}
                          </p>
                        </div>
                        <Link to={`/dashboard/bookings/${b.id}`}>
                          <Button size="sm" variant="outline">
                            View
                          </Button>
                        </Link>
                      </div>
                    ))}
                </div>
              )}
            </Card>

            <Card className="p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--pd-ink)]">
                  Recent Completed Jobs
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('EARNINGS')}
                  className="cursor-pointer text-xs font-semibold text-[var(--pd-primary)] hover:underline"
                >
                  Earnings
                </button>
              </div>
              {pastJobs.filter((b) => b.status === 'COMPLETED').length === 0 ? (
                <p className="mt-4 text-xs text-[var(--pd-ink-muted)]">
                  Completed trips and client ratings will appear here.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[var(--pd-border)]">
                  {pastJobs
                    .filter((b) => b.status === 'COMPLETED')
                    .slice(0, 4)
                    .map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-2 py-3 text-xs"
                      >
                        <div>
                          <p className="font-mono font-semibold text-[var(--pd-ink)]">
                            {b.bookingCode}
                          </p>
                          <p className="text-[var(--pd-ink-muted)]">{b.pickupLocation}</p>
                        </div>
                        <span className="font-mono font-semibold text-[var(--pd-primary)] tabular-nums">
                          {getStatusLabel(b.status)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : tab === 'JOBS' ? (
        <div className="space-y-5">
          <div className="flex w-fit flex-wrap items-center gap-1 rounded-xl border border-[var(--pd-border)] bg-[var(--pd-surface)] p-1">
            {[
              { id: 'ALL', label: `All (${bookings.length})` },
              { id: 'PENDING', label: `Pending Requests (${pendingRequests.length})` },
              { id: 'UPCOMING', label: `Upcoming (${upcomingAssignments.length})` },
              { id: 'COMPLETED', label: `Past (${pastJobs.length})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() =>
                  setJobFilter(f.id as 'ALL' | 'PENDING' | 'UPCOMING' | 'COMPLETED')
                }
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  jobFilter === f.id
                    ? 'bg-[var(--pd-primary)] text-white'
                    : 'text-[var(--pd-ink-muted)] hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredJobs.length === 0 ? (
            <EmptyState
              title="No jobs in this view"
              description="Customer chauffeur bookings and dispatch requests matching this filter appear here."
            />
          ) : (
            <div className="space-y-4">
              {filteredJobs.map((b) => (
                <Card key={b.id} className="p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          to={`/dashboard/bookings/${b.id}`}
                          className="font-mono text-sm font-semibold text-[var(--pd-ink)] hover:text-[var(--pd-primary)]"
                        >
                          {b.bookingCode}
                        </Link>
                        <StatusText status={b.status} />
                        {b.driverDecision ? (
                          <span className="text-xs text-[var(--pd-ink-muted)]">
                            · Response: {getStatusLabel(b.driverDecision)}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm font-medium text-[var(--pd-ink)]">
                        {b.customerName} · {b.customerPhone}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--pd-ink-muted)]">
                        {b.pickupLocation}
                        {b.destination ? ` → ${b.destination}` : ''} ·{' '}
                        {formatDateTimeFull(b.startDate)}
                        {b.vehicleName ? ` · Vehicle: ${b.vehicleName}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mr-2 font-mono text-base font-bold text-[var(--pd-ink)] tabular-nums">
                        {formatNaira(b.subtotalNgn)}
                      </span>
                      <Link to={`/dashboard/bookings/${b.id}`}>
                        <Button size="sm" variant="outline">
                          Details
                        </Button>
                      </Link>

                      {b.driverDecision === 'PENDING' &&
                      !['CANCELLED', 'REFUNDED', 'COMPLETED'].includes(b.status) ? (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleDecision(b.id, 'ACCEPTED')}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Accept</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDecision(b.id, 'REJECTED')}
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </Button>
                        </>
                      ) : null}

                      {b.status === 'CONFIRMED' && b.driverDecision === 'ACCEPTED' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleStatusTransition(b.id, 'IN_PROGRESS')}
                        >
                          Start Trip
                        </Button>
                      ) : null}

                      {b.status === 'IN_PROGRESS' ? (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleStatusTransition(b.id, 'COMPLETED')}
                        >
                          Mark Completed
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'AVAILABILITY' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-5">
            <h2 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
              Dispatch Availability Status
            </h2>
            <p className="mt-1 text-xs text-[var(--pd-ink-muted)]">
              Switch offline when you are unavailable for new customer assignments.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {['AVAILABLE', 'BUSY', 'OFFLINE'].map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={availabilityStatus === st ? 'secondary' : 'outline'}
                  onClick={() => handleQuickAvailability(st)}
                >
                  {getStatusLabel(st)}
                </Button>
              ))}
            </div>

            <div className="mt-6 border-t border-[var(--pd-border)] pt-5">
              <h3 className="font-display text-base font-semibold text-[var(--pd-ink)]">
                Block Specific Dates
              </h3>
              <form onSubmit={handleAddBlock} className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs text-[var(--pd-ink-muted)]">Start</label>
                    <Input
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={blockStart}
                      onChange={(e) => setBlockStart(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[var(--pd-ink-muted)]">End</label>
                    <Input
                      type="date"
                      min={blockStart || new Date().toISOString().slice(0, 10)}
                      value={blockEnd}
                      onChange={(e) => setBlockEnd(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Input
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Reason (e.g. Personal Leave)"
                />
                <Button type="submit" variant="primary" size="sm">
                  Save Blocked Dates
                </Button>
              </form>
            </div>
          </Card>

          <Card className="p-6 lg:col-span-7">
            <h2 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
              Scheduled Unavailable Windows ({blocks.length})
            </h2>
            {blocks.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No blocked dates"
                  description="All open dates are currently bookable when your dispatch status is Available."
                />
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[var(--pd-border)]">
                {blocks.map((bl) => (
                  <div
                    key={bl.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <p className="font-mono font-medium text-[var(--pd-ink)] tabular-nums">
                        {new Date(bl.startDate).toLocaleDateString('en-NG')} –{' '}
                        {new Date(new Date(bl.endDate).getTime() - 24 * 60 * 60 * 1000).toLocaleDateString('en-NG')}
                      </p>
                      <p className="mt-0.5 text-[var(--pd-ink-muted)]">{bl.reason}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteBlock(bl.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      <span className="text-red-700">Remove</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : tab === 'EARNINGS' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MetricCard
              label="Completed Earnings"
              value={formatNaira(completedEarningsNgn)}
            />
            <MetricCard
              label="Pending Payouts"
              value={formatNaira(pendingEarningsNgn)}
            />
            <MetricCard label="Completed Paid Jobs" value={completedJobsCount} />
          </div>

          {earningsLedger.length === 0 ? (
            <EmptyState
              title="No payout records yet"
              description="Customer booking payments are not driver payouts. Your earnings will appear here only after a driver payout is recorded in Moura's transaction ledger."
            />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[var(--pd-ink-muted)]">
                  Showing {earningsLedger.length} earning record{earningsLedger.length === 1 ? '' : 's'}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const stamp = new Date().toISOString().slice(0, 10);
                    downloadCsv(
                      `moura-driver-earnings-${stamp}.csv`,
                      ['Booking Code', 'Payout Reference', 'Service Type', 'Payout Amount (NGN)', 'Payout Status', 'Created Date'],
                      earningsLedger.map((item) => [
                        item.bookingCode,
                        item.reference,
                        item.serviceType,
                        item.amountNgn,
                        item.status,
                        item.createdAt,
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
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Payout Reference</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3 text-right">Payout Amount</th>
                    <th className="px-4 py-3">Payout Status</th>
                    <th className="px-4 py-3">Created Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--pd-border)]">
                  {earningsLedger.map((item) => (
                    <tr
                      key={item.bookingId}
                      className="transition-colors hover:bg-[var(--pd-bg)]"
                    >
                      <td className="px-4 py-3 font-mono text-xs">
                        <Link
                          to={`/dashboard/bookings/${item.bookingId}`}
                          className="font-semibold text-[var(--pd-primary)] hover:underline"
                        >
                          {item.bookingCode}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--pd-ink-muted)]">
                        {item.reference}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--pd-ink)]">
                        {getStatusLabel(item.serviceType)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[var(--pd-ink)] tabular-nums">
                        {formatNaira(item.amountNgn)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText status={item.status} />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--pd-ink-subtle)] tabular-nums">
                        {formatDateTimeFull(item.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </Card>
            </div>
          )}
        </div>
      ) : tab === 'PROFILE' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <h2 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
              Driver Profile, Qualifications & Rates
            </h2>
            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center gap-4 border-b border-[var(--pd-border)] pb-4">
                <SafeImage
                  src={photoUrl}
                  alt={fullName}
                  fallbackType="driver"
                  className="h-16 w-16 rounded-2xl border border-[var(--pd-border)] object-cover object-top"
                />
                <div className="space-y-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--pd-border-strong)] bg-[var(--pd-surface)] px-4 py-2 text-xs font-medium text-[var(--pd-ink)] hover:bg-[var(--pd-surface-muted)]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          setPhotoUrl(await readImageFileAsDataUrl(f, 640));
                        } catch (err: unknown) {
                          setError(err instanceof Error ? err.message : 'Photo error.');
                        }
                      }}
                    />
                  </label>
                  <div className="flex gap-2">
                    {AVATAR_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setPhotoUrl(p.url)}
                        className={`h-8 w-8 cursor-pointer overflow-hidden rounded-full border-2 ${
                          photoUrl === p.url
                            ? 'border-[var(--pd-primary)]'
                            : 'border-transparent'
                        }`}
                      >
                        <img
                          src={p.url}
                          alt={p.label}
                          className="h-full w-full object-cover object-top"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--pd-ink)]">
                    Full Name
                  </label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--pd-ink)]">
                    Phone Number
                  </label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--pd-ink)]">
                    Primary Location
                  </label>
                  <Select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  >
                    {LAGOS_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--pd-ink)]">
                    Years of Experience
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(Number(e.target.value) || 1)}
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-[var(--pd-ink)]">
                  Qualifications & Categories
                </p>
                <div className="flex flex-wrap gap-2">
                  {DRIVER_CATEGORIES.map((cat) => {
                    const active = categories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setCategories((prev) =>
                            prev.includes(cat)
                              ? prev.filter((c) => c !== cat)
                              : [...prev, cat]
                          )
                        }
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[var(--pd-primary)] bg-[var(--pd-primary)] text-white'
                            : 'border-[var(--pd-border)] bg-[var(--pd-surface)] text-[var(--pd-ink-muted)] hover:text-[var(--pd-ink)]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--pd-ink)]">
                  Languages Spoken (comma-separated)
                </label>
                <Input
                  value={languagesInput}
                  onChange={(e) => setLanguagesInput(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--pd-ink)]">
                  Professional Biography
                </label>
                <Textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs text-[var(--pd-ink-muted)]">Hourly (₦)</label>
                  <Input
                    type="number"
                    value={hourlyRateNgn}
                    onChange={(e) => setHourlyRateNgn(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[var(--pd-ink-muted)]">Daily (₦)</label>
                  <Input
                    type="number"
                    value={dailyRateNgn}
                    onChange={(e) => setDailyRateNgn(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[var(--pd-ink-muted)]">Weekly (₦)</label>
                  <Input
                    type="number"
                    value={weeklyRateNgn}
                    onChange={(e) => setWeeklyRateNgn(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[var(--pd-ink-muted)]">Monthly (₦)</label>
                  <Input
                    type="number"
                    value={monthlyRateNgn}
                    onChange={(e) => setMonthlyRateNgn(Number(e.target.value))}
                  />
                </div>
              </div>

              <Button type="submit" variant="primary">
                Save Profile & Rates
              </Button>
            </form>
          </Card>

          <Card className="p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
                Verification Documents
              </h2>
              <StatusText status={profile?.verificationStatus || 'PENDING'} />
            </div>
            <p className="mt-1 text-xs text-[var(--pd-ink-muted)]">
              Required: FRSC Driver’s Licence, LASDRI certificate, and NIN. Upload a clear scan or photo (PNG, JPEG, WEBP, or PDF; max 650KB). Submitted: ${REQUIRED_DRIVER_DOC_TYPES.length - missingRequiredDocs.length}/${REQUIRED_DRIVER_DOC_TYPES.length} required documents.
            </p>

            <form onSubmit={handleUploadDocument} className="mt-4 space-y-3">
              <Select
                value={docType}
                onChange={(e) => {
                  setDocType(e.target.value);
                  setDocFileUrl('');
                }}
              >
                <option value="DRIVERS_LICENSE">FRSC Driver’s Licence</option>
                <option value="LASDRI_CERT">LASDRI Certification</option>
                <option value="NIN_ID">National Identity (NIN)</option>
                <option value="BACKGROUND_CHECK">Police Background Clearance</option>
              </Select>
              <Input
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                placeholder="Document / Licence Number"
                required
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--pd-border-strong)] bg-[var(--pd-surface)] px-4 py-2 text-xs font-medium text-[var(--pd-ink)] hover:bg-[var(--pd-surface-muted)]">
                  <FileCheck2 className="h-3.5 w-3.5" />
                  <span>{docFileUrl ? 'File Attached' : 'Attach Scan (Required)'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    className="sr-only"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        setDocFileUrl(await readDocumentFileAsDataUrl(f));
                      } catch (err: unknown) {
                        setError(err instanceof Error ? err.message : 'File error.');
                      }
                    }}
                  />
                </label>
                <Button type="submit" variant="secondary" size="sm" disabled={!docFileUrl}>
                  Submit Document
                </Button>
              </div>
            </form>

            <div className="mt-5 divide-y divide-[var(--pd-border)] border-t border-[var(--pd-border)]">
              {documents.length === 0 ? (
                <p className="py-4 text-xs text-[var(--pd-ink-muted)]">
                  No documents submitted yet.
                </p>
              ) : (
                documents.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-[var(--pd-ink)]">
                        {d.docType.replace(/_/g, ' ')}
                      </p>
                      <p className="font-mono text-[var(--pd-ink-muted)]">
                        {d.maskedDocumentNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {d.hasFile ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setPreviewDoc(d)}
                        >
                          View Scan
                        </Button>
                      ) : null}
                      <StatusText status={d.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      ) : tab === 'NOTIFICATIONS' ? (
        <NotificationsPanel />
      ) : (
        <AccountSettingsPanel />
      )}

      <DocumentPreviewModal
        docId={previewDoc?.id ?? null}
        title={previewDoc ? previewDoc.docType.replace(/_/g, ' ') : ''}
        subtitle={previewDoc?.maskedDocumentNumber}
        onClose={() => setPreviewDoc(null)}
      />
    </DashboardShell>
  );
}
