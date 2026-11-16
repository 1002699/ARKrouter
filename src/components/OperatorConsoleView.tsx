import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ClipboardCheck,
  FileText,
  Layers,
  Scale,
  TerminalSquare,
} from 'lucide-react';
import { AuditRecord, SectorId, getSectorById } from '../data/arkRegistry';
import { WorkflowWorkbench } from './WorkflowWorkbench';
import { SectorRegistryView } from './SectorRegistryView';
import { AuditLedgerView } from './AuditLedgerView';
import { GovernanceView } from './GovernanceView';

type ConsoleTab = 'workbench' | 'review_queue' | 'sectors' | 'audit' | 'governance';

interface OperatorConsoleViewProps {
  initialSectorId: SectorId;
  onExitConsole: () => void;
}

export const OperatorConsoleView: React.FC<OperatorConsoleViewProps> = ({
  initialSectorId,
  onExitConsole,
}) => {
  const [activeTab, setActiveTab] = useState<ConsoleTab>('workbench');
  const [selectedSectorId, setSelectedSectorId] = useState<SectorId>(initialSectorId);
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>([]);
  const [activeRecord, setActiveRecord] = useState<AuditRecord | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setIsLoading(true);
        const res = await fetch('/api/ark/audit');
        const data = await res.json();
        if (mounted && Array.isArray(data.records)) {
          setAuditRecords(data.records);
          setActiveRecord(data.records[0] ?? null);
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const pendingCount = useMemo(
    () => auditRecords.filter((r) => r.reviewDecision === 'PENDING').length,
    [auditRecords],
  );

  const activeSector = getSectorById(selectedSectorId);

  const navItems: Array<{ id: ConsoleTab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'workbench', label: 'Workflow Workbench', icon: <TerminalSquare className="w-4 h-4" /> },
    {
      id: 'review_queue',
      label: 'Human Review Queue',
      icon: <ClipboardCheck className="w-4 h-4" />,
      count: pendingCount,
    },
    { id: 'sectors', label: 'Sector Registry', icon: <Layers className="w-4 h-4" /> },
    { id: 'audit', label: 'Audit Ledger', icon: <FileText className="w-4 h-4" /> },
    { id: 'governance', label: 'Governance & Rules', icon: <Scale className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex bg-[#F5F5F7] text-[#111111]">
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:shrink-0 bg-white border-r border-black/[0.08] sticky top-0 h-screen">
        <div className="px-4 h-16 border-b border-black/[0.08] flex items-center justify-between gap-2 bg-white">
          <div className="h-10 w-24 overflow-hidden flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/ark-logo_058ba306.svg"
              alt="ARK Innovative"
              referrerPolicy="no-referrer"
              className="w-[200px] h-[100px] max-w-none shrink-0"
            />
          </div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#555555]">
            Console
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive ? 'bg-[#111111] text-white' : 'text-[#555555] hover:bg-[#F5F5F7] hover:text-[#111111]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono tabular-nums text-xs text-amber-600 font-semibold">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onExitConsole}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Public Website
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-6 sticky top-0 z-20">
          <div className="text-sm text-slate-600 truncate">
            <span className="font-semibold text-slate-900">ARK Operations Console</span>
            <span className="mx-2 text-slate-400">/</span>
            <span>{activeSector.codename}</span>
          </div>
          <button
            type="button"
            onClick={onExitConsole}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Website
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="max-w-[1320px] mx-auto">
            {isLoading && (
              <div className="mb-4 text-xs text-slate-500">Loading audit ledger...</div>
            )}
            {activeTab === 'workbench' && (
              <WorkflowWorkbench
                selectedSectorId={selectedSectorId}
                onSelectSector={setSelectedSectorId}
                activeRecord={activeRecord}
                onRecordCreated={(rec) => {
                  setAuditRecords((prev) => [rec, ...prev]);
                  setActiveRecord(rec);
                }}
                onRecordUpdated={(updated) => {
                  setAuditRecords((prev) =>
                    prev.map((r) => (r.taskId === updated.taskId ? updated : r)),
                  );
                  if (activeRecord?.taskId === updated.taskId) {
                    setActiveRecord(updated);
                  }
                }}
              />
            )}
            {activeTab === 'review_queue' && (
              <AuditLedgerView
                key="console-review"
                records={auditRecords}
                initialQueueOnly={true}
                onInspectInWorkbench={(rec) => {
                  setSelectedSectorId(rec.sectorId);
                  setActiveRecord(rec);
                  setActiveTab('workbench');
                }}
                onRecordUpdated={(updated) => {
                  setAuditRecords((prev) =>
                    prev.map((r) => (r.taskId === updated.taskId ? updated : r)),
                  );
                }}
              />
            )}
            {activeTab === 'sectors' && (
              <SectorRegistryView
                onLaunchSector={(id) => {
                  setSelectedSectorId(id);
                  setActiveTab('workbench');
                }}
              />
            )}
            {activeTab === 'audit' && (
              <AuditLedgerView
                key="console-audit"
                records={auditRecords}
                initialQueueOnly={false}
                onInspectInWorkbench={(rec) => {
                  setSelectedSectorId(rec.sectorId);
                  setActiveRecord(rec);
                  setActiveTab('workbench');
                }}
                onRecordUpdated={(updated) => {
                  setAuditRecords((prev) =>
                    prev.map((r) => (r.taskId === updated.taskId ? updated : r)),
                  );
                }}
              />
            )}
            {activeTab === 'governance' && <GovernanceView />}
          </div>
        </main>
      </div>
    </div>
  );
};
