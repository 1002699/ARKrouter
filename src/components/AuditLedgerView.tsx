import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  AuditRecord,
  ComplianceStatus,
  ReviewDecision,
  SECTOR_REGISTRY,
  SectorId,
} from '../data/arkRegistry';

interface AuditLedgerViewProps {
  records: AuditRecord[];
  initialQueueOnly?: boolean;
  onInspectInWorkbench: (record: AuditRecord) => void;
  onRecordUpdated: (record: AuditRecord) => void;
}

export const AuditLedgerView: React.FC<AuditLedgerViewProps> = ({
  records,
  initialQueueOnly = false,
  onInspectInWorkbench,
  onRecordUpdated,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sectorFilter, setSectorFilter] = useState<SectorId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ComplianceStatus | 'ALL'>('ALL');
  const [queueFilter, setQueueFilter] = useState<'ALL' | 'PENDING_REVIEW'>(
    initialQueueOnly ? 'PENDING_REVIEW' : 'ALL',
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    records[0]?.taskId ?? null,
  );

  // Quick sign-off state for selected row
  const [reviewerName, setReviewerName] = useState<string>('A. Kagy, Authorized Counsel');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (sectorFilter !== 'all' && rec.sectorId !== sectorFilter) return false;
      if (statusFilter !== 'ALL' && rec.complianceCheck.status !== statusFilter) return false;
      if (queueFilter === 'PENDING_REVIEW' && rec.reviewDecision !== 'PENDING') return false;
      if (q) {
        const hay = `${rec.taskId} ${rec.codename} ${rec.sectorLabel} ${rec.prompt} ${rec.sha256Hash}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, searchQuery, sectorFilter, statusFilter, queueFilter]);

  const selectedRecord =
    filteredRecords.find((r) => r.taskId === selectedTaskId) ?? filteredRecords[0] ?? null;

  const handleExportCsv = () => {
    const headers = [
      'Timestamp_UTC',
      'Task_ID',
      'Sector',
      'Codename',
      'Compliance_Status',
      'Human_Review_Required',
      'Review_Decision',
      'SHA256_Hash',
      'Prompt',
    ];
    const rows = filteredRecords.map((r) => [
      r.timestampUtc,
      r.taskId,
      `"${r.sectorLabel.replace(/"/g, '""')}"`,
      r.codename,
      r.complianceCheck.status,
      r.humanReviewRequired ? 'Y' : 'N',
      r.reviewDecision,
      r.sha256Hash,
      `"${r.prompt.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ark-audit-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSignOff = async (taskId: string, decision: ReviewDecision) => {
    if (!reviewerName.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/ark/audit/${taskId}/signoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          reviewedBy: reviewerName.trim(),
          reviewNotes: reviewNotes.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.record) {
        onRecordUpdated(data.record);
        setReviewNotes('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              {queueFilter === 'PENDING_REVIEW'
                ? 'Human-in-the-Loop Review Queue'
                : 'Immutable Audit Ledger'}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Tamper-evident chronological record of prompts, state checks, compliance determinations, and attorney sign-offs.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Task ID, hash, prompt..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by sector"
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value as SectorId | 'all')}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-800 focus:border-blue-700 focus:outline-none"
            >
              <option value="all">All Sectors</option>
              {SECTOR_REGISTRY.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.codename} — {s.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded">
              {(['ALL', 'PASS', 'FLAGGED', 'FAIL'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status === 'ALL' ? 'All Statuses' : status}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded shrink-0">
            <button
              type="button"
              onClick={() => setQueueFilter('ALL')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                queueFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Logs ({records.length})
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('PENDING_REVIEW')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                queueFilter === 'PENDING_REVIEW'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pending Sign-Off ({records.filter((r) => r.reviewDecision === 'PENDING').length})
            </button>
          </div>
        </div>

        {/* High-Density Audit Table */}
        {filteredRecords.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-900">
              No audit records match the active filter criteria.
            </p>
            <p className="text-xs text-slate-500">
              Reset filters or execute a workflow in the Workbench to append a new immutable entry.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSectorFilter('all');
                setStatusFilter('ALL');
                setQueueFilter('ALL');
              }}
              className="mt-2 px-3.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Timestamp (UTC)</th>
                  <th className="py-2.5 px-4">Task ID</th>
                  <th className="py-2.5 px-4">Sector Agent</th>
                  <th className="py-2.5 px-4">Task Summary</th>
                  <th className="py-2.5 px-4">Compliance</th>
                  <th className="py-2.5 px-4">Human Gate</th>
                  <th className="py-2.5 px-4">SHA-256 Digest</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredRecords.map((rec) => {
                  const isSelected = selectedRecord?.taskId === rec.taskId;
                  return (
                    <tr
                      key={rec.taskId}
                      onClick={() => setSelectedTaskId(rec.taskId)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {rec.timestampUtc}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {rec.taskId.slice(0, 8)}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                        {rec.codename}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 max-w-sm truncate">
                        {rec.prompt}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-semibold whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            rec.complianceCheck.status === 'PASS'
                              ? 'text-emerald-700'
                              : rec.complianceCheck.status === 'FAIL'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {rec.complianceCheck.status === 'PASS' ? (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5" />
                          )}
                          {rec.complianceCheck.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono whitespace-nowrap text-slate-700">
                        {rec.reviewDecision}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {rec.sha256Hash.slice(0, 12)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Selected Record Inspector */}
      {selectedRecord && (
        <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono tabular-nums text-slate-500">
                Audit Entry · {selectedRecord.taskId} · SHA-256: {selectedRecord.sha256Hash}
              </div>
              <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                {selectedRecord.sectorLabel}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onInspectInWorkbench(selectedRecord)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Open in Workbench
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1">Task Prompt</div>
                <p className="text-sm text-slate-800 leading-relaxed">{selectedRecord.prompt}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1">
                  Operational Summary
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {selectedRecord.operationalSummary}
                </p>
              </div>

              {selectedRecord.humanReviewRequired && (
                <div className="p-4 rounded border border-amber-200 bg-amber-50/50 space-y-3">
                  <div className="text-xs font-semibold text-slate-900">
                    Human-in-the-Loop Disposition: {selectedRecord.reviewDecision}
                  </div>
                  {selectedRecord.reviewDecision === 'PENDING' ? (
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                        placeholder="Reviewer Name & Credential"
                        className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                      />
                      <input
                        type="text"
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        placeholder="Disposition rationale..."
                        className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleSignOff(selectedRecord.taskId, 'APPROVED')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded"
                        >
                          Approve &amp; Release
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleSignOff(selectedRecord.taskId, 'AMENDED')}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded"
                        >
                          Amend &amp; Remand
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleSignOff(selectedRecord.taskId, 'ESCALATED_COUNSEL')}
                          className="px-3 py-1.5 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 hover:bg-red-100 rounded"
                        >
                          Escalate to Counsel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>
                        Signed off by {selectedRecord.reviewedBy} ({selectedRecord.reviewedAtUtc}) —{' '}
                        {selectedRecord.reviewNotes}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                Standardized YAML Audit Payload
              </div>
              <pre className="p-4 rounded-md bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
                {selectedRecord.yamlOutput}
              </pre>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
