import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AccountSettingsPanel } from '../components/AccountSettingsPanel';
import { DashboardShell } from '../components/DashboardShell';
import { DocumentPreviewModal } from '../components/DocumentPreviewModal';
import {
  AdminAuditLogPanel,
  AdminPaymentsLedgerPanel,
  MetricCard,
  NotificationsPanel,
  WorkspaceAlert,
  WorkspaceSkeleton,
  buildRoleNavItems,
  getRoleSectionLabel,
} from '../components/workspace';
import { Button, Card, Input, Select, StatusText } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { getWorkspaceLabel, parseTabParam } from '../lib/routes';
import {
  formatDateTimeFull,
  formatNaira,
  type BookingRecord,
  type DriverProfile,
  type Vehicle,
} from '../lib/format';

interface SanitizedDriverDoc {
  id: number;
  driverId: number;
  docType: string;
  maskedDocumentNumber: string;
  hasFile: boolean;
  status: string;
  verifiedAt: string | null;
  createdAt: string;
}

interface AdminDriverItem extends DriverProfile {
  documents?: SanitizedDriverDoc[];
}

interface AdminOwnerItem {
  id: number;
  userId: number;
  companyName: string;
  location: string;
  contactPhone: string;
  verificationStatus: string;
  ownerEmail: string;
  ownerFullName: string;
  createdAt: string;
}

interface AdminOverview {
  stats: {
    totalCustomers: number;
    registeredDrivers: number;
    registeredOwners: number;
    registeredVehicles: number;
    totalBookings: number;
    grossRevenueNgn: number;
    commissionRatePct: number;
  };
  pendingDrivers: AdminDriverItem[];
  allDrivers: AdminDriverItem[];
  pendingOwners: AdminOwnerItem[];
  allOwners: AdminOwnerItem[];
  pendingVehicles: Vehicle[];
  allVehicles: Vehicle[];
  bookings: BookingRecord[];
  users: {
    id: number;
    email: string;
    fullName: string;
    phone: string | null;
    role: string;
    isActive: boolean;
    isDemo: boolean;
    createdAt: string;
  }[];
}

type AdminTab =
  | 'VERIFICATIONS'
  | 'BOOKINGS'
  | 'PAYMENTS'
  | 'USERS'
  | 'AUDIT'
  | 'NOTIFICATIONS'
  | 'SETTINGS';

const ADMIN_TABS = [
  'VERIFICATIONS',
  'BOOKINGS',
  'PAYMENTS',
  'USERS',
  'AUDIT',
  'NOTIFICATIONS',
  'SETTINGS',
] as const;

export function AdminDashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<AdminOverview | null>(null);
  const tab = parseTabParam(searchParams.get('tab'), ADMIN_TABS, 'VERIFICATIONS');
  const setTab = useCallback(
    (nextTab: AdminTab) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextTab === 'VERIFICATIONS') {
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
  const [loading, setLoading] = useState(true);
  const [commissionInput, setCommissionInput] = useState(10);
  const [previewDoc, setPreviewDoc] = useState<SanitizedDriverDoc | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminOverview>('/api/admin/overview');
      setData(res);
      setCommissionInput(res.stats.commissionRatePct);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load admin overview.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function verifyDriver(driverId: number, status: 'VERIFIED' | 'REJECTED') {
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/admin/drivers/${driverId}/verify`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      setMessage(`Driver #${driverId} marked ${status}.`);
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update driver.');
    }
  }

  async function verifyOwner(ownerId: number, status: 'VERIFIED' | 'REJECTED') {
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/admin/owners/${ownerId}/verify`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      setMessage(`Fleet owner #${ownerId} marked ${status}.`);
      loadOverview();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to update fleet owner.'
      );
    }
  }

  async function approveVehicle(vehicleId: number, status: 'APPROVED' | 'REJECTED') {
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/admin/vehicles/${vehicleId}/approve`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      setMessage(`Vehicle #${vehicleId} marked ${status}.`);
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update vehicle.');
    }
  }

  async function updateBooking(
    bookingId: number,
    payload: { status?: string; disputeStatus?: string }
  ) {
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/admin/bookings/${bookingId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setMessage(
        payload.status === 'REFUNDED'
          ? `Paystack refund initiated for booking #${bookingId}.`
          : `Booking #${bookingId} updated.`
      );
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Booking update failed.');
    }
  }

  async function toggleUserActive(userId: number, isActive: boolean) {
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      });
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'User update failed.');
    }
  }

  async function saveCommission(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/admin/settings/commission', {
        method: 'PATCH',
        body: JSON.stringify({ commissionRatePct: commissionInput }),
      });
      setMessage(`Platform commission rate updated to ${commissionInput}%.`);
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Commission update failed.');
    }
  }

  const pendingQueueCount = data
    ? data.pendingDrivers.length +
      data.pendingOwners.length +
      data.pendingVehicles.length
    : 0;

  const ownersById = new Map(
    (data?.allOwners || []).map((owner) => [owner.id, owner])
  );

  const navItems = buildRoleNavItems('ADMIN', {
    VERIFICATIONS: pendingQueueCount > 0 ? pendingQueueCount : undefined,
    BOOKINGS: data?.bookings.length,
    USERS: data?.users.length,
  });

  return (
    <DashboardShell
      workspaceLabel={getWorkspaceLabel('ADMIN')}
      sectionLabel={getRoleSectionLabel('ADMIN', tab)}
      title="ProDrivers Operations & Admin Console"
      subtitle={`Authenticated administrator: ${user?.email || ''}`}
      navItems={navItems}
      activeNav={tab}
      onNavChange={(id) => setTab(id as AdminTab)}
    >
      {message ? <WorkspaceAlert variant="success" message={message} /> : null}
      {error ? (
        <WorkspaceAlert variant="error" message={error} onRetry={loadOverview} />
      ) : null}

      {loading || !data ? (
        <WorkspaceSkeleton rows={4} />
      ) : (
        <div className="space-y-6">
          {tab === 'VERIFICATIONS' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                {[
                  { label: 'Total Customers', val: data.stats.totalCustomers },
                  { label: 'Registered Drivers', val: data.stats.registeredDrivers },
                  { label: 'Registered Vehicles', val: data.stats.registeredVehicles },
                  { label: 'Total Bookings', val: data.stats.totalBookings },
                  {
                    label: 'Paid Gross Volume',
                    val: formatNaira(data.stats.grossRevenueNgn),
                  },
                ].map((kpi) => (
                  <MetricCard key={kpi.label} label={kpi.label} value={kpi.val} />
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card className="p-6">
                  <h2 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
                    Driver Verifications ({data.allDrivers.length})
                  </h2>
                  <div className="mt-4 divide-y divide-[var(--pd-border)]">
                    {data.allDrivers.map((d) => (
                      <div key={d.id} className="py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[var(--pd-ink)]">
                              {d.fullName}
                            </p>
                            <p className="text-xs text-[var(--pd-ink-muted)]">
                              {d.location} · {d.yearsExperience} yrs
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusText status={d.verificationStatus} />
                            {d.verificationStatus !== 'VERIFIED' ? (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => verifyDriver(d.id, 'VERIFIED')}
                              >
                                Verify
                              </Button>
                            ) : null}
                            {d.verificationStatus !== 'REJECTED' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => verifyDriver(d.id, 'REJECTED')}
                              >
                                Reject
                              </Button>
                            ) : null}
                          </div>
                        </div>

                        {d.documents && d.documents.length > 0 ? (
                          <div className="mt-2.5 space-y-1.5 rounded-lg bg-[var(--pd-surface-muted)] p-2.5">
                            {d.documents.map((doc) => (
                              <div
                                key={doc.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-medium text-[var(--pd-ink)]">
                                    {doc.docType.replace(/_/g, ' ')}
                                  </span>
                                  <span className="font-mono text-[var(--pd-ink-muted)]">
                                    {doc.maskedDocumentNumber}
                                  </span>
                                  <StatusText status={doc.status} />
                                </div>
                                {doc.hasFile ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setPreviewDoc(doc)}
                                  >
                                    View Scan
                                  </Button>
                                ) : (
                                  <span className="text-[var(--pd-ink-subtle)]">No file</span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-6">
                  <h2 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
                    Vehicle Approvals ({data.allVehicles.length})
                  </h2>
                  <div className="mt-4 divide-y divide-[var(--pd-border)]">
                    {data.allVehicles.map((v) => {
                      const owner = ownersById.get(v.ownerId);
                      const ownerVerified = owner?.verificationStatus === 'VERIFIED';
                      return (
                        <div
                          key={v.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[var(--pd-ink)]">
                              {v.year} {v.make} {v.model}
                            </p>
                            <p className="text-xs text-[var(--pd-ink-muted)]">
                              {v.plateNumber} · {v.location} ·{' '}
                              {formatNaira(v.dailyRateNgn)}/day
                            </p>
                            <p className="mt-0.5 text-[11px] text-[var(--pd-ink-subtle)]">
                              Owner: {owner?.companyName || `#${v.ownerId}`} (
                              {owner?.verificationStatus || 'UNKNOWN'})
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusText status={v.approvalStatus} />
                            {v.approvalStatus !== 'APPROVED' ? (
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={!ownerVerified}
                                title={
                                  ownerVerified
                                    ? 'Approve vehicle for marketplace'
                                    : 'Verify fleet owner before approving vehicle'
                                }
                                onClick={() => approveVehicle(v.id, 'APPROVED')}
                              >
                                {ownerVerified ? 'Approve' : 'Owner Unverified'}
                              </Button>
                            ) : null}
                            {v.approvalStatus !== 'REJECTED' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => approveVehicle(v.id, 'REJECTED')}
                              >
                                Reject
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>

              <Card className="p-6">
                <h2 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
                  Fleet Owner Verifications ({data.allOwners.length})
                </h2>
                <p className="mt-0.5 text-xs text-[var(--pd-ink-muted)]">
                  Verify fleet partners before their vehicles can be approved for public listings and bookings.
                </p>
                <div className="mt-4 divide-y divide-[var(--pd-border)]">
                  {data.allOwners.map((owner) => (
                    <div
                      key={owner.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--pd-ink)]">
                          {owner.companyName}
                        </p>
                        <p className="text-xs text-[var(--pd-ink-muted)]">
                          {owner.ownerFullName} ({owner.ownerEmail}) ·{' '}
                          {owner.location} · {owner.contactPhone}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusText status={owner.verificationStatus} />
                        {owner.verificationStatus !== 'VERIFIED' ? (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => verifyOwner(owner.id, 'VERIFIED')}
                          >
                            Verify Owner
                          </Button>
                        ) : null}
                        {owner.verificationStatus !== 'REJECTED' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => verifyOwner(owner.id, 'REJECTED')}
                          >
                            Reject
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          ) : tab === 'BOOKINGS' ? (
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--pd-border)] bg-[var(--pd-bg)] text-xs font-semibold text-[var(--pd-ink-muted)]">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Pickup</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Dispute</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--pd-border)]">
                  {data.bookings.map((b) => (
                    <tr
                      key={b.id}
                      className="transition-colors hover:bg-[var(--pd-bg)]"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        <Link
                          to={`/dashboard/bookings/${b.id}`}
                          className="text-[var(--pd-primary)] hover:underline"
                        >
                          {b.bookingCode}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--pd-ink-muted)]">
                        <p className="font-medium text-[var(--pd-ink)]">
                          {b.customerName}
                        </p>
                        <p className="font-mono text-[var(--pd-ink-subtle)] tabular-nums">
                          {formatDateTimeFull(b.startDate)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--pd-ink-muted)]">
                        {b.pickupLocation}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[var(--pd-ink)] tabular-nums">
                        {formatNaira(b.totalAmountNgn)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText status={b.status} />
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {b.disputeStatus === 'OPEN' ? (
                          <div className="space-y-1">
                            <span className="font-semibold text-amber-700">
                              OPEN: {b.disputeReason}
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateBooking(b.id, { disputeStatus: 'RESOLVED' })
                              }
                            >
                              Resolve
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[var(--pd-ink-subtle)]">
                            {b.disputeStatus || 'NONE'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Select
                          className="h-8 w-36 py-1 text-xs"
                          value={b.status}
                          onChange={(e) =>
                            updateBooking(b.id, { status: e.target.value })
                          }
                        >
                          {[
                            'PENDING',
                            'AWAITING_PAYMENT',
                            'CONFIRMED',
                            'IN_PROGRESS',
                            'COMPLETED',
                            'CANCELLED',
                            'REFUNDED',
                          ].map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ) : tab === 'PAYMENTS' ? (
            <AdminPaymentsLedgerPanel />
          ) : tab === 'USERS' ? (
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--pd-border)] bg-[var(--pd-bg)] text-xs font-semibold text-[var(--pd-ink-muted)]">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--pd-border)]">
                  {data.users.map((u) => (
                    <tr
                      key={u.id}
                      className="transition-colors hover:bg-[var(--pd-bg)]"
                    >
                      <td className="px-4 py-3 text-xs font-medium text-[var(--pd-ink)]">
                        {u.fullName}
                        {u.isDemo ? (
                          <span className="ml-2 text-[11px] text-[var(--pd-ink-subtle)]">
                            (Demo)
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--pd-ink-muted)]">
                        {u.email}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--pd-ink)]">
                        {u.role}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText status={u.isActive ? 'AVAILABLE' : 'OFFLINE'} />
                      </td>
                      <td className="px-4 py-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleUserActive(u.id, !u.isActive)}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ) : tab === 'AUDIT' ? (
            <AdminAuditLogPanel />
          ) : tab === 'NOTIFICATIONS' ? (
            <NotificationsPanel />
          ) : (
            <div className="space-y-6">
              <Card className="max-w-md p-6">
                <h2 className="font-display text-lg font-semibold text-[var(--pd-ink)]">
                  Platform Commission Management
                </h2>
                <p className="mt-1 text-xs text-[var(--pd-ink-muted)]">
                  Applied automatically on the server to all new booking quotes and Paystack checkouts.
                </p>
                <form onSubmit={saveCommission} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--pd-ink)]">
                      Service Fee Percentage (%)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={40}
                      value={commissionInput}
                      onChange={(e) => setCommissionInput(Number(e.target.value))}
                      required
                    />
                  </div>
                  <Button type="submit" variant="primary">
                    Save Commission Rate
                  </Button>
                </form>
              </Card>

              <AccountSettingsPanel />
            </div>
          )}
        </div>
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
