import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ClipboardCheck,
  FileText,
  Inbox,
  Layers,
  LogIn,
  LogOut,
  Menu,
  RefreshCw,
  Router,
  Scale,
  TerminalSquare,
  X,
} from 'lucide-react';
import {
  AuditRecord,
  InquiryRecord,
  RouterDeviceCatalogItem,
  RouterDeviceNode,
  SectorId,
  getSectorById,
} from '../data/arkRegistry';
import { useAuth } from '../contexts/AuthContext';
import { subscribeInquiriesFromFirestore } from '../lib/arkFirestore';
import { WorkflowWorkbench } from './WorkflowWorkbench';
import { SectorRegistryView } from './SectorRegistryView';
import { AuditLedgerView } from './AuditLedgerView';
import { GovernanceView } from './GovernanceView';
import { RouterDevicesConsoleView } from './RouterDevicesConsoleView';
import { InquiriesConsoleView } from './InquiriesConsoleView';

type ConsoleTab =
  | 'workbench'
  | 'review_queue'
  | 'router'
  | 'inquiries'
  | 'sectors'
  | 'audit'
  | 'governance';

interface OperatorConsoleViewProps {
  initialSectorId: SectorId;
  onExitConsole: () => void;
}

export const OperatorConsoleView: React.FC<OperatorConsoleViewProps> = ({
  initialSectorId,
  onExitConsole,
}) => {
  const { user, authReady, isAdmin, signingIn, signInWithGoogle, signOutAccount } = useAuth();
  const [activeTab, setActiveTab] = useState<ConsoleTab>('workbench');
  const [selectedSectorId, setSelectedSectorId] = useState<SectorId>(initialSectorId);
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>([]);
  const [activeRecord, setActiveRecord] = useState<AuditRecord | null>(null);
  const [focusedAuditTaskId, setFocusedAuditTaskId] = useState<string | null>(null);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [routerDevices, setRouterDevices] = useState<RouterDeviceNode[]>([]);
  const [routerCatalog, setRouterCatalog] = useState<RouterDeviceCatalogItem[]>([]);
  const [draftPromptOverride, setDraftPromptOverride] = useState<{
    sectorId: SectorId;
    prompt: string;
    nonce: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  const loadConsoleState = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [auditRes, inqRes, devRes] = await Promise.all([
        fetch('/api/ark/audit'),
        fetch('/api/ark/inquiries'),
        fetch('/api/ark/router/devices'),
      ]);

      if (!auditRes.ok || !inqRes.ok || !devRes.ok) {
        throw new Error('Unable to synchronize console state from server.');
      }

      const [auditData, inqData, devData] = await Promise.all([
        auditRes.json(),
        inqRes.json(),
        devRes.json(),
      ]);

      if (Array.isArray(auditData.records)) {
        setAuditRecords(auditData.records);
        setActiveRecord((prev) =>
          prev
            ? auditData.records.find((r: AuditRecord) => r.taskId === prev.taskId) ??
              auditData.records[0] ??
              null
            : auditData.records[0] ?? null,
        );
      }
      if (Array.isArray(inqData.inquiries)) {
        setInquiries(inqData.inquiries);
      }
      if (Array.isArray(devData.devices)) {
        setRouterDevices(devData.devices);
      }
      if (Array.isArray(devData.catalog)) {
        setRouterCatalog(devData.catalog);
      }
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load console data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConsoleState();
  }, [loadConsoleState]);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const unsubscribe = subscribeInquiriesFromFirestore(user.uid, isAdmin, (cloudInquiries) => {
      if (cloudInquiries.length === 0) return;
      setInquiries((prev) => {
        const mergedMap = new Map<string, InquiryRecord>();
        for (const item of prev) mergedMap.set(item.inquiryId, item);
        for (const item of cloudInquiries) mergedMap.set(item.inquiryId, item);
        return Array.from(mergedMap.values()).sort((a, b) =>
          b.submittedAtUtc.localeCompare(a.submittedAtUtc),
        );
      });
    });
    return () => unsubscribe();
  }, [authReady, user, isAdmin]);

  const pendingReviewCount = useMemo(
    () => auditRecords.filter((r) => r.reviewDecision === 'PENDING').length,
    [auditRecords],
  );

  const newInquiryCount = useMemo(
    () => inquiries.filter((i) => i.status === 'NEW').length,
    [inquiries],
  );

  const activeSector = getSectorById(selectedSectorId);

  const navItems: Array<{
    id: ConsoleTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: 'workbench',
      label: 'Workflow Workbench',
      shortLabel: 'Workbench',
      icon: <TerminalSquare className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'review_queue',
      label: 'Human Review Queue',
      shortLabel: 'Reviews',
      icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
      count: pendingReviewCount,
    },
    {
      id: 'router',
      label: 'Matter Router & Nodes',
      shortLabel: 'Matter Hub',
      icon: <Router className="w-4 h-4 shrink-0" />,
      count: routerDevices.length,
    },
    {
      id: 'inquiries',
      label: 'Router Reservations',
      shortLabel: 'Inquiries',
      icon: <Inbox className="w-4 h-4 shrink-0" />,
      count: newInquiryCount,
    },
    {
      id: 'sectors',
      label: 'Sector Registry',
      shortLabel: 'Sectors',
      icon: <Layers className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'audit',
      label: 'Audit Ledger',
      shortLabel: 'Audit Log',
      icon: <FileText className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'governance',
      label: 'Governance & Rules',
      shortLabel: 'Governance',
      icon: <Scale className="w-4 h-4 shrink-0" />,
    },
  ];

  const handleSelectTab = (tab: ConsoleTab) => {
    setActiveTab(tab);
    setMobileDrawerOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F5F5F7] text-[#111111]">
      {/* Desktop Sidebar */}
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

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[#111111] text-white'
                    : 'text-[#555555] hover:bg-[#F5F5F7] hover:text-[#111111]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[11px] font-semibold ${
                      isActive
                        ? 'text-white/80'
                        : item.id === 'review_queue' || item.id === 'inquiries'
                          ? 'text-amber-700'
                          : 'text-[#555555]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-black/[0.08] space-y-2">
          {user ? (
            <div className="px-2.5 py-2 rounded-lg bg-[#F5F5F7] flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-medium text-[#111111] truncate">
                  {user.displayName || user.email}
                </div>
                <div className="text-[11px] text-[#555555] truncate">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={signOutAccount}
                title="Sign out"
                className="p-1.5 text-[#555555] hover:text-[#111111] rounded-md shrink-0"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={signInWithGoogle}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" />
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
          <button
            type="button"
            onClick={onExitConsole}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#111111] bg-[#F5F5F7] hover:bg-black/[0.08] rounded-full transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Website
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Console Header Bar */}
        <header className="h-16 bg-white border-b border-black/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((v) => !v)}
              className="lg:hidden p-1.5 rounded-md border border-black/15 text-[#111111] hover:bg-[#F5F5F7] shrink-0"
              aria-label="Toggle console menu"
            >
              {mobileDrawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div className="text-xs sm:text-sm text-[#555555] truncate">
              <span className="font-semibold text-[#111111]">ARK Operations Console</span>
              <span className="mx-2 text-black/25">/</span>
              <span className="font-mono text-xs">{activeSector.codename}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!user && (
              <button
                type="button"
                disabled={signingIn}
                onClick={signInWithGoogle}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign in</span>
              </button>
            )}
            <button
              type="button"
              disabled={isLoading}
              onClick={loadConsoleState}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onExitConsole}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Website
            </button>
          </div>
        </header>

        {/* Responsive Navigation Bar below lg */}
        <div className="lg:hidden bg-white border-b border-black/[0.08] px-4 py-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#111111] text-white'
                      : 'bg-[#F5F5F7] text-[#555555] hover:text-[#111111]'
                  }`}
                >
                  {item.icon}
                  <span>{item.shortLabel}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono tabular-nums text-[11px] opacity-80">
                      ({item.count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Mobile Slide-Down Full Labels Drawer */}
        {mobileDrawerOpen && (
          <div className="lg:hidden bg-white border-b border-black/[0.08] px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium ${
                    isActive ? 'bg-[#111111] text-white' : 'text-[#555555] hover:bg-[#F5F5F7]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono tabular-nums">{item.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6">
          <div className="max-w-[1320px] mx-auto space-y-4">
            {loadError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3 text-xs text-red-800">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{loadError}</span>
                </div>
                <button
                  type="button"
                  onClick={loadConsoleState}
                  className="px-3 py-1 bg-white border border-red-300 rounded-full font-medium hover:bg-red-100 whitespace-nowrap"
                >
                  Retry
                </button>
              </div>
            )}

            {activeTab === 'workbench' && (
              <WorkflowWorkbench
                selectedSectorId={selectedSectorId}
                onSelectSector={setSelectedSectorId}
                activeRecord={activeRecord}
                draftPromptOverride={draftPromptOverride}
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
                  if (activeRecord?.taskId === updated.taskId) {
                    setActiveRecord(updated);
                  }
                }}
              />
            )}

            {activeTab === 'router' && (
              <RouterDevicesConsoleView
                devices={routerDevices}
                catalog={routerCatalog}
                onDevicePaired={(dev, auditRec) => {
                  setRouterDevices((prev) => [dev, ...prev]);
                  setAuditRecords((prev) => [auditRec, ...prev]);
                }}
                onDeviceUpdated={(dev, auditRec) => {
                  setRouterDevices((prev) =>
                    prev.map((d) => (d.id === dev.id ? dev : d)),
                  );
                  setAuditRecords((prev) => [auditRec, ...prev]);
                }}
                onDeviceRemoved={(devId, auditRec) => {
                  setRouterDevices((prev) => prev.filter((d) => d.id !== devId));
                  setAuditRecords((prev) => [auditRec, ...prev]);
                }}
                onInspectAuditTask={(taskId) => {
                  setFocusedAuditTaskId(taskId);
                  setActiveTab('audit');
                }}
              />
            )}

            {activeTab === 'inquiries' && (
              <InquiriesConsoleView
                inquiries={inquiries}
                onInquiryUpdated={(updated) => {
                  setInquiries((prev) =>
                    prev.map((i) => (i.inquiryId === updated.inquiryId ? updated : i)),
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
                focusedTaskId={focusedAuditTaskId}
                onInspectInWorkbench={(rec) => {
                  setSelectedSectorId(rec.sectorId);
                  setActiveRecord(rec);
                  setActiveTab('workbench');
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

            {activeTab === 'governance' && (
              <GovernanceView
                onTestTriggerPrompt={(sectorId, promptText) => {
                  setSelectedSectorId(sectorId);
                  setDraftPromptOverride({
                    sectorId,
                    prompt: promptText,
                    nonce: Date.now(),
                  });
                  setActiveTab('workbench');
                }}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
