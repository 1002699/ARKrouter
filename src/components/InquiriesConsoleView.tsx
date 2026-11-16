import React, { useMemo, useState } from 'react';
import { CheckCircle2, Mail, Search } from 'lucide-react';
import { InquiryRecord, InquiryStatus } from '../data/arkRegistry';
import { useAuth } from '../contexts/AuthContext';
import { updateInquiryInFirestore } from '../lib/arkFirestore';

interface InquiriesConsoleViewProps {
  inquiries: InquiryRecord[];
  onInquiryUpdated: (updated: InquiryRecord) => void;
}

const STATUS_OPTIONS: InquiryStatus[] = ['NEW', 'CONTACTED', 'PROVISIONING', 'SCHEDULED'];

export const InquiriesConsoleView: React.FC<InquiriesConsoleViewProps> = ({
  inquiries,
  onInquiryUpdated,
}) => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | 'ALL'>('ALL');
  const [selectedId, setSelectedId] = useState<string>(inquiries[0]?.inquiryId ?? '');
  const [draftStatus, setDraftStatus] = useState<InquiryStatus>(inquiries[0]?.status ?? 'NEW');
  const [draftNotes, setDraftNotes] = useState<string>(inquiries[0]?.operatorNotes ?? '');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<boolean>(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.inquiryId} ${item.name} ${item.email} ${item.interestType} ${item.sectorFocus} ${item.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [inquiries, searchQuery, statusFilter]);

  const selected = useMemo(
    () => filtered.find((i) => i.inquiryId === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  const handleSelectRow = (item: InquiryRecord) => {
    setSelectedId(item.inquiryId);
    setDraftStatus(item.status);
    setDraftNotes(item.operatorNotes ?? '');
    setErrorMsg(null);
    setSavedBanner(false);
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setErrorMsg(null);
    setSavedBanner(false);
    try {
      const res = await fetch(`/api/ark/inquiries/${selected.inquiryId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: draftStatus,
          operatorNotes: draftNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update reservation.');
      }
      if (user && user.emailVerified) {
        try {
          await updateInquiryInFirestore(selected.inquiryId, {
            status: draftStatus,
            operatorNotes: draftNotes.trim(),
            updatedAtUtc: data.inquiry.updatedAtUtc || new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
          });
        } catch (fireErr) {
          console.error('Inquiry cloud update skipped/deferred:', fireErr);
        }
      }
      onInquiryUpdated(data.inquiry);
      setSavedBanner(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save inquiry update.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-black/[0.08] rounded-xl">
        <div className="px-6 py-4 border-b border-black/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-lg font-medium text-[#111111]">
              Router Reservations &amp; Partnership Inquiries
            </h1>
            <p className="text-xs text-[#555555] mt-0.5">
              Live intake queue from the public ARK AI Router reservation form. Track onboarding, India EMS pilot allocation, and governance briefs.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#555555]">
            Total Queue: <strong className="text-[#111111]">{inquiries.length}</strong> · New:{' '}
            <strong className="text-[#111111]">
              {inquiries.filter((i) => i.status === 'NEW').length}
            </strong>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-6 py-3.5 border-b border-black/[0.08] bg-[#F5F5F7]/70 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#555555] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, inquiry ID..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-black/15 rounded-md text-[#111111] placeholder:text-[#555555]/60 focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-0.5 bg-black/[0.06] rounded-md">
            {(['ALL', ...STATUS_OPTIONS] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-white text-[#111111] shadow-xs'
                    : 'text-[#555555] hover:text-[#111111]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-[#111111]">No matching reservations found.</p>
            <p className="text-xs text-[#555555]">
              Submit a router reservation from the public website or clear the active filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/[0.08] bg-[#F5F5F7]/60 text-xs font-semibold text-[#555555]">
                  <th className="py-2.5 px-4">Inquiry ID</th>
                  <th className="py-2.5 px-4">Submitted (UTC)</th>
                  <th className="py-2.5 px-4">Applicant</th>
                  <th className="py-2.5 px-4">Interest Type</th>
                  <th className="py-2.5 px-4">Sector Focus</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] text-xs">
                {filtered.map((item) => {
                  const isSelected = selected?.inquiryId === item.inquiryId;
                  return (
                    <tr
                      key={item.inquiryId}
                      onClick={() => handleSelectRow(item)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#111111]/[0.05]' : 'hover:bg-[#F5F5F7]/70'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-[#111111] whitespace-nowrap">
                        {item.inquiryId}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#555555] whitespace-nowrap">
                        {item.submittedAtUtc}
                      </td>
                      <td className="py-2.5 px-4 text-[#111111]">
                        <div className="font-medium">{item.name}</div>
                        <div className="text-[11px] text-[#555555]">{item.email}</div>
                      </td>
                      <td className="py-2.5 px-4 text-[#111111] whitespace-nowrap">
                        {item.interestType}
                      </td>
                      <td className="py-2.5 px-4 text-[#555555] max-w-xs truncate">
                        {item.sectorFocus}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-semibold whitespace-nowrap">
                        <span
                          className={
                            item.status === 'NEW'
                              ? 'text-amber-700'
                              : item.status === 'SCHEDULED'
                                ? 'text-emerald-700'
                                : 'text-[#111111]'
                          }
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <section className="bg-white border border-black/[0.08] rounded-xl divide-y divide-black/[0.08]">
          <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono tabular-nums text-[#555555]">
                {selected.inquiryId} · Submitted {selected.submittedAtUtc}
              </div>
              <h2 className="font-display text-lg font-medium text-[#111111] mt-0.5">
                {selected.name} ({selected.email})
              </h2>
            </div>
            <a
              href={`mailto:${selected.email}?subject=ARK%20Innovative%20Onboarding%20(%23${selected.inquiryId})`}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              Email Applicant
            </a>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4 text-xs">
              <div>
                <div className="font-semibold text-[#111111] mb-1">Deployment Request</div>
                <p className="text-sm text-[#111111]">{selected.interestType}</p>
                <p className="text-[#555555] mt-0.5">{selected.sectorFocus}</p>
              </div>
              <div>
                <div className="font-semibold text-[#111111] mb-1">Applicant Notes</div>
                <p className="text-sm text-[#555555] leading-relaxed">
                  {selected.notes || 'No additional hardware or integration notes supplied.'}
                </p>
              </div>
              {selected.updatedAtUtc && (
                <div className="text-[11px] font-mono text-[#555555] tabular-nums">
                  Last updated by operator at {selected.updatedAtUtc}
                </div>
              )}
            </div>

            <form onSubmit={handleSaveUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                  Onboarding Disposition Status
                </label>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setDraftStatus(st);
                        setSavedBanner(false);
                      }}
                      className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        draftStatus === st
                          ? 'bg-[#111111] border-[#111111] text-white'
                          : 'bg-white border-black/15 text-[#555555] hover:border-[#111111] hover:text-[#111111]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="ark-operator-triage-notes"
                  className="block text-xs font-semibold text-[#111111] mb-1.5"
                >
                  Operator Triage &amp; Dispatch Notes
                </label>
                <textarea
                  id="ark-operator-triage-notes"
                  rows={3}
                  value={draftNotes}
                  onChange={(e) => {
                    setDraftNotes(e.target.value);
                    setSavedBanner(false);
                  }}
                  placeholder="Record NDA verification, EMS unit reservation batch, or review schedule..."
                  className="w-full rounded-md border border-black/15 bg-white px-3 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}
              {savedBanner && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Disposition persisted cleanly to server state.</span>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Disposition'}
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
};
