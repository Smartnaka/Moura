import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { downloadCsv } from '../../lib/export';
import { formatDateTimeFull } from '../../lib/format';
import { Button, Card, EmptyState, Input, cn } from '../ui';
import { WorkspaceAlert, WorkspaceSkeleton } from './DashboardContent';

interface AdminAuditLogItem {
  id: number;
  eventType: string;
  outcome: string;
  actorEmail: string | null;
  targetEmail: string | null;
  tokenFingerprint: string | null;
  reason: string;
  ipAddress: string | null;
  createdAt: string;
}

export function AdminAuditLogPanel() {
  const [logs, setLogs] = useState<AdminAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | 'ALLOWED' | 'DENIED'>('ALL');
  const [query, setQuery] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ logs: AdminAuditLogItem[] }>(
        '/api/admin/audit-logs'
      );
      setLogs(res.logs || []);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load security audit logs.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (outcomeFilter !== 'ALL' && log.outcome !== outcomeFilter) return false;
      if (!q) return true;
      return (
        log.eventType.toLowerCase().includes(q) ||
        log.reason.toLowerCase().includes(q) ||
        (log.actorEmail || '').toLowerCase().includes(q) ||
        (log.targetEmail || '').toLowerCase().includes(q) ||
        (log.ipAddress || '').toLowerCase().includes(q)
      );
    });
  }, [logs, outcomeFilter, query]);

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `prodrivers-audit-log-${stamp}.csv`,
      ['Timestamp', 'Event Type', 'Outcome', 'Actor Email', 'Target Email', 'Reason', 'Token Fingerprint', 'IP Address'],
      filteredLogs.map((log) => [
        log.createdAt,
        log.eventType,
        log.outcome,
        log.actorEmail || '',
        log.targetEmail || '',
        log.reason,
        log.tokenFingerprint || '',
        log.ipAddress || '',
      ])
    );
  };

  if (loading) {
    return <WorkspaceSkeleton rows={4} />;
  }

  if (error) {
    return (
      <WorkspaceAlert variant="error" message={error} onRetry={loadLogs} />
    );
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--pd-border)] bg-[var(--pd-bg)] p-1">
            {(['ALL', 'ALLOWED', 'DENIED'] as const).map((out) => {
              const count =
                out === 'ALL'
                  ? logs.length
                  : logs.filter((l) => l.outcome === out).length;
              return (
                <button
                  key={out}
                  type="button"
                  onClick={() => setOutcomeFilter(out)}
                  className={cn(
                    'cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                    outcomeFilter === out
                      ? 'bg-[var(--pd-primary)] text-white'
                      : 'text-[var(--pd-ink-muted)] hover:bg-[var(--pd-surface)] hover:text-[var(--pd-ink)]'
                  )}
                >
                  {out === 'ALL' ? 'All Events' : out} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pd-ink-subtle)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search event, email, reason, IP..."
                className="pl-9"
                aria-label="Search audit log"
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={filteredLogs.length === 0}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </Button>
            <Button size="sm" variant="outline" onClick={loadLogs}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>
      </Card>

      {filteredLogs.length === 0 ? (
        <EmptyState
          title="No security audit events found"
          description="Role changes, bootstrap activity, and denied privileged requests are recorded here."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--pd-border)] bg-[var(--pd-bg)] text-xs font-semibold text-[var(--pd-ink-muted)]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pd-border)]">
              {filteredLogs.map((log) => (
                <tr
                  key={log.id}
                  className="transition-colors hover:bg-[var(--pd-bg)]"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--pd-ink-subtle)] tabular-nums">
                    {formatDateTimeFull(log.createdAt)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-[var(--pd-ink)]">
                    {log.eventType}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={cn(
                        'text-xs font-semibold',
                        log.outcome === 'ALLOWED'
                          ? 'text-[var(--pd-primary)]'
                          : 'text-red-700'
                      )}
                    >
                      {log.outcome}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--pd-ink-muted)]">
                    {log.actorEmail || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--pd-ink-muted)]">
                    {log.targetEmail || '—'}
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-[var(--pd-ink)]">
                    <div>{log.reason}</div>
                    {log.tokenFingerprint ? (
                      <div className="mt-0.5 font-mono text-[10px] text-[var(--pd-ink-subtle)]">
                        Token: {log.tokenFingerprint}
                      </div>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--pd-ink-subtle)]">
                    {log.ipAddress || '—'}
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
