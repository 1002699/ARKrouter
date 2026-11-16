import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import {
  AuditRecord,
  LEGAL_ADJACENT_DISCLAIMER,
  ReviewDecision,
  SECTOR_REGISTRY,
  SectorId,
  getSectorById,
} from '../data/arkRegistry';
import { useAuth } from '../contexts/AuthContext';
import { saveAuditEntryToFirestore, updateAuditSignoffInFirestore } from '../lib/arkFirestore';

interface WorkflowWorkbenchProps {
  selectedSectorId: SectorId;
  onSelectSector: (id: SectorId) => void;
  activeRecord: AuditRecord | null;
  draftPromptOverride?: { sectorId: SectorId; prompt: string; nonce: number } | null;
  onRecordCreated: (record: AuditRecord) => void;
  onRecordUpdated: (record: AuditRecord) => void;
}

export const WorkflowWorkbench: React.FC<WorkflowWorkbenchProps> = ({
  selectedSectorId,
  onSelectSector,
  activeRecord,
  draftPromptOverride,
  onRecordCreated,
  onRecordUpdated,
}) => {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState<string>('');
  const [lastOverrideNonce, setLastOverrideNonce] = useState<number>(0);
  const [crossSectorCleared, setCrossSectorCleared] = useState<boolean>(false);
  const [secondarySectors, setSecondarySectors] = useState<SectorId[]>([]);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [copiedYaml, setCopiedYaml] = useState<boolean>(false);

  // Human sign-off form state
  const [reviewerName, setReviewerName] = useState<string>('A. Kagy, Authorized Counsel');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  if (draftPromptOverride && draftPromptOverride.nonce !== lastOverrideNonce) {
    setLastOverrideNonce(draftPromptOverride.nonce);
    setPrompt(draftPromptOverride.prompt);
    setErrorMsg(null);
  }

  const sector = getSectorById(selectedSectorId);

  const handleToggleSecondary = (id: SectorId) => {
    setSecondarySectors((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSectorChange = (id: SectorId) => {
    onSelectSector(id);
    setSecondarySectors((prev) => prev.filter((item) => item !== id));
    setErrorMsg(null);
  };

  const handleExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim().length < 10) {
      setErrorMsg('Enter an operational task description of at least 10 characters.');
      return;
    }

    setIsExecuting(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/ark/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectorId: selectedSectorId,
          prompt: prompt.trim(),
          crossSectorCleared,
          secondarySectors: crossSectorCleared ? secondarySectors : [],
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Workflow execution failed.');
      }

      if (user && user.emailVerified && data.record) {
        try {
          await saveAuditEntryToFirestore(user.uid, data.record);
        } catch (fireErr) {
          console.error('Unable to sync audit entry to Firestore:', fireErr);
        }
      }

      onRecordCreated(data.record);
      setActiveStageIdx(0);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach execution engine.';
      setErrorMsg(msg);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleSignOff = async (decision: ReviewDecision) => {
    if (!activeRecord) return;
    if (reviewerName.trim().length < 2) {
      setReviewError('Reviewer name and credential title are required.');
      return;
    }

    setIsSubmittingReview(true);
    setReviewError(null);

    try {
      const response = await fetch(`/api/ark/audit/${activeRecord.taskId}/signoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          reviewedBy: reviewerName.trim(),
          reviewNotes: reviewNotes.trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to record sign-off.');
      }

      if (user && user.emailVerified && data.record) {
        try {
          await updateAuditSignoffInFirestore(activeRecord.taskId, {
            reviewDecision: decision,
            reviewedBy: reviewerName.trim(),
            reviewNotes: reviewNotes.trim(),
          }).catch(() => saveAuditEntryToFirestore(user.uid, data.record));
        } catch (fireErr) {
          console.error('Unable to sync review sign-off to Firestore:', fireErr);
        }
      }

      onRecordUpdated(data.record);
      setReviewNotes('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-off submission failed.';
      setReviewError(msg);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleCopyYaml = async () => {
    if (!activeRecord) return;
    try {
      await navigator.clipboard.writeText(activeRecord.yamlOutput);
      setCopiedYaml(true);
      setTimeout(() => setCopiedYaml(false), 1800);
    } catch {
      setCopiedYaml(false);
    }
  };

  const handleDownloadYaml = () => {
    if (!activeRecord) return;
    const blob = new Blob([activeRecord.yamlOutput], { type: 'text/yaml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ark-audit-${activeRecord.taskId.slice(0, 8)}.yaml`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const selectedStage = activeRecord?.pipeline[activeStageIdx] ?? activeRecord?.pipeline[0];

  return (
    <div className="space-y-6">
      {/* Sector Lock & Task Configuration */}
      <section className="bg-white border border-black/[0.08] rounded-xl">
        <div className="px-6 py-4 border-b border-black/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-lg font-medium text-[#111111]">
              Operational Workflow Workbench
            </h1>
            <p className="text-xs text-[#555555] mt-0.5">
              Select a sector envelope to lock agent scope, then execute a live 5-stage governed Gemini workflow.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#555555] font-mono tabular-nums">
            <span>Agent: {sector.codename}</span>
            <span aria-hidden="true">·</span>
            <span>Delegation Limit: ${sector.delegationLimitUsd.toLocaleString('en-US')}</span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* 8-Sector Selector Grid */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label className="text-xs font-semibold tracking-wide text-[#111111]">
                1. Sector Scope Lock
              </label>
              <span className="text-xs text-[#555555]">
                Single-sector isolation enforced unless Orchestration Clearance is granted
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SECTOR_REGISTRY.map((item) => {
                const isSelected = item.id === selectedSectorId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSectorChange(item.id)}
                    className={`text-left px-3.5 py-3 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                      isSelected
                        ? 'bg-[#111111] border-[#111111] text-white'
                        : 'bg-white border-black/[0.08] text-[#111111] hover:border-[#111111]/40 hover:bg-[#F5F5F7]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          isSelected ? 'text-white/65' : 'text-[#555555]'
                        }`}
                      >
                        0{item.index} · {item.codename}
                      </span>
                      {isSelected && <Lock className="w-3.5 h-3.5 text-white/75 shrink-0" />}
                    </div>
                    <div className="text-sm font-medium mt-1 truncate">{item.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Sector Envelope Summary & Cross-Sector Toggle */}
          <div className="pt-4 border-t border-black/[0.08] grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-2">
              <div className="text-xs font-semibold text-[#111111]">
                Authorized Operational Scope ({sector.codename})
              </div>
              <p className="text-sm text-[#555555] leading-relaxed">{sector.primaryScope}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#555555] pt-1">
                <span className="font-medium text-[#111111]">Frameworks:</span>
                <span>{sector.frameworks.join(' · ')}</span>
                <span aria-hidden="true">/</span>
                <span className="font-medium text-[#111111]">Privacy:</span>
                <span>{sector.privacyProtocol}</span>
              </div>
            </div>

            <div className="border border-black/[0.08] rounded-lg p-3.5 bg-[#F5F5F7]/70 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#111111]">
                  Orchestration Layer Clearance
                </span>
                <button
                  type="button"
                  onClick={() => setCrossSectorCleared((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                    crossSectorCleared
                      ? 'bg-[#111111] border-[#111111] text-white'
                      : 'bg-white border-black/15 text-[#111111] hover:border-[#111111]'
                  }`}
                >
                  {crossSectorCleared ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      Cleared
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      Locked
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-[#555555]">
                {crossSectorCleared
                  ? 'Select secondary sectors authorized for cross-sector coordination:'
                  : 'Cross-sector data queries are blocked by default.'}
              </p>
              {crossSectorCleared && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {SECTOR_REGISTRY.filter((s) => s.id !== selectedSectorId).map((s) => (
                    <label
                      key={s.id}
                      className="flex items-center gap-1.5 text-xs text-[#111111] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={secondarySectors.includes(s.id)}
                        onChange={() => handleToggleSecondary(s.id)}
                        className="rounded border-black/25 text-[#111111] focus:ring-[#111111]"
                      />
                      <span className="truncate">{s.codename}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Preset Scenarios + Prompt Form */}
          <form onSubmit={handleExecute} className="pt-4 border-t border-black/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="ark-task-prompt" className="text-xs font-semibold text-[#111111]">
                2. Task Instruction &amp; Test Scenarios
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {sector.scenarios.map((scenario) => (
                  <button
                    key={scenario.id}
                    type="button"
                    onClick={() => {
                      setPrompt(scenario.prompt);
                      setErrorMsg(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#111111] bg-[#F5F5F7] hover:bg-black/[0.08] rounded-md border border-black/[0.08] transition-colors whitespace-nowrap shrink-0"
                    title={scenario.expectedPath}
                  >
                    Load: {scenario.title} ({scenario.classification === 'Standard Workflow' ? 'Nominal' : 'Escalation'})
                  </button>
                ))}
                {activeRecord && activeRecord.prompt !== prompt && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSectorChange(activeRecord.sectorId);
                      setPrompt(activeRecord.prompt);
                      setErrorMsg(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#555555] bg-white hover:text-[#111111] rounded-md border border-black/15 transition-colors whitespace-nowrap shrink-0"
                  >
                    Clone Inspected Prompt
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="ark-task-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={`Describe an operational, compliance, or transactional task for ${sector.codename}...`}
              className="w-full rounded-lg border border-black/15 bg-white px-4 py-3 text-sm text-[#111111] placeholder:text-[#555555]/60 focus:border-[#111111] focus:outline-none"
            />

            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-[#555555]">
                Every prompt, intermediate stage, and output is cryptographically chained with SHA-256 and persisted to the Audit Ledger.
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setPrompt('');
                    setErrorMsg(null);
                  }}
                  disabled={isExecuting || !prompt}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#111111] bg-white border border-black/15 rounded-full hover:border-[#111111] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear
                </button>
                <button
                  type="submit"
                  disabled={isExecuting}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <Play className="w-3.5 h-3.5" />
                  {isExecuting ? 'Executing 5-Stage Pipeline...' : 'Run Workflow'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Loading Skeleton */}
      {isExecuting && (
        <section className="bg-white border border-black/[0.08] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-4 w-56 bg-black/[0.08] rounded animate-pulse" />
            <div className="h-4 w-32 bg-black/[0.08] rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {['PARSE', 'PLAN', 'EXECUTE', 'VERIFY', 'REPORT'].map((stage) => (
              <div
                key={stage}
                className="h-12 border border-black/[0.08] bg-[#F5F5F7] rounded-lg flex items-center justify-center text-xs font-mono text-[#555555]"
              >
                {stage}
              </div>
            ))}
          </div>
          <div className="h-20 bg-[#F5F5F7] rounded-lg animate-pulse" />
        </section>
      )}

      {/* Execution Result & Governance Panel */}
      {!isExecuting && activeRecord && (
        <section className="bg-white border border-black/[0.08] rounded-xl divide-y divide-black/[0.08]">
          {/* Mandatory Legal-Adjacent Disclaimer */}
          {activeRecord.isLegalAdjacent && (
            <div className="px-6 py-3 bg-amber-50/80 flex items-center gap-2.5 text-xs font-semibold text-amber-950 rounded-t-xl">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{LEGAL_ADJACENT_DISCLAIMER}</span>
            </div>
          )}

          {/* Header Summary */}
          <div className="px-6 py-5 flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#555555] font-mono tabular-nums">
                <span>{activeRecord.sectorLabel}</span>
                <span aria-hidden="true">·</span>
                <span>Task {activeRecord.taskId.slice(0, 8)}</span>
                <span aria-hidden="true">·</span>
                <span>{activeRecord.timestampUtc}</span>
              </div>
              <h2 className="font-display text-lg font-medium text-[#111111]">
                Execution Report &amp; Compliance Verification
              </h2>
              <p className="text-sm text-[#111111] leading-relaxed pt-1">
                {activeRecord.operationalSummary}
              </p>
              <div className="text-xs text-[#555555] pt-1">
                Confidence: <span className="font-medium text-[#111111]">{activeRecord.confidenceLevel}</span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold ${
                  activeRecord.complianceCheck.status === 'PASS'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : activeRecord.complianceCheck.status === 'FAIL'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                {activeRecord.complianceCheck.status === 'PASS' ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : (
                  <ShieldAlert className="w-4 h-4" />
                )}
                <span>Compliance: {activeRecord.complianceCheck.status}</span>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#555555]">
                {activeRecord.humanReviewRequired
                  ? `Review: ${activeRecord.reviewDecision}`
                  : 'Review: Autonomous'}
              </span>
            </div>
          </div>

          {/* 5-Stage Pipeline Stepper */}
          <div className="p-6 space-y-4">
            <div className="text-xs font-semibold text-[#111111]">
              5-Stage Workflow Execution Pipeline
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {activeRecord.pipeline.map((step, idx) => {
                const isActive = idx === activeStageIdx;
                const statusColor =
                  step.status === 'COMPLETED'
                    ? 'text-emerald-700'
                    : step.status === 'HALTED'
                      ? 'text-red-700'
                      : 'text-amber-700';
                return (
                  <button
                    key={step.stage}
                    type="button"
                    onClick={() => setActiveStageIdx(idx)}
                    className={`px-3 py-2.5 rounded-lg border text-left transition-colors ${
                      isActive
                        ? 'bg-[#111111] border-[#111111] text-white'
                        : 'bg-[#F5F5F7]/70 border-black/[0.08] text-[#111111] hover:bg-[#F5F5F7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-mono font-semibold">
                        0{idx + 1}. {step.stage}
                      </span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 ${isActive ? 'text-white/60' : 'text-[#555555]'}`}
                      />
                    </div>
                    <div
                      className={`text-xs font-medium mt-1 ${
                        isActive ? 'text-white/80' : statusColor
                      }`}
                    >
                      {step.status}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedStage && (
              <div className="p-4 rounded-lg border border-black/[0.08] bg-[#F5F5F7]/70 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-[#111111]">
                    Stage {selectedStage.stage} — {selectedStage.status}
                  </span>
                </div>
                <p className="text-sm text-[#111111]">{selectedStage.summary}</p>
                {selectedStage.details.length > 0 && (
                  <ul className="space-y-1 pt-1 text-xs text-[#555555] list-disc pl-4">
                    {selectedStage.details.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Compliance Matrix & Data Accessed */}
          <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-[#111111]">
                Regulatory Framework Verification
              </h3>
              <div className="border border-black/[0.08] rounded-lg divide-y divide-black/[0.08]">
                {activeRecord.complianceCheck.frameworksEvaluated.map((fw, idx) => (
                  <div key={idx} className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-[#111111]">{fw.framework}</div>
                      <div className="text-xs text-[#555555] mt-0.5">{fw.note}</div>
                    </div>
                    <span
                      className={`text-xs font-mono font-semibold shrink-0 ${
                        fw.result === 'PASS'
                          ? 'text-emerald-700'
                          : fw.result === 'FAIL'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {fw.result}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-[#111111]">
                Least-Privilege Data Envelope Accessed
              </h3>
              <div className="border border-black/[0.08] rounded-lg divide-y divide-black/[0.08]">
                {activeRecord.dataAccessed.map((sys, idx) => (
                  <div key={idx} className="px-3.5 py-2.5">
                    <div className="text-sm font-medium text-[#111111]">{sys.system}</div>
                    <div className="text-xs font-mono text-[#555555] mt-1">
                      Fields: {sys.fields.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-xs text-[#555555]">
                <span className="font-semibold text-[#111111]">Exceptions:</span>{' '}
                {activeRecord.exceptions}
              </div>
            </div>
          </div>

          {/* Human-in-the-Loop Escalation & Sign-Off */}
          {activeRecord.humanReviewRequired && (
            <div className="p-6 bg-amber-50/40 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <h3 className="text-sm font-semibold text-[#111111]">
                    Human-in-the-Loop Governance Gate
                  </h3>
                </div>
                <span className="text-xs font-mono font-semibold text-amber-800">
                  Status: {activeRecord.reviewDecision}
                </span>
              </div>

              <ul className="space-y-1 text-sm text-[#111111] list-disc pl-5">
                {(activeRecord.escalationReasons.length > 0
                  ? activeRecord.escalationReasons
                  : activeRecord.humanReviewItems
                ).map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>

              {activeRecord.reviewDecision === 'PENDING' ? (
                <div className="pt-3 border-t border-amber-200/80 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#111111] mb-1">
                        Authorized Attorney / Operator
                      </label>
                      <input
                        type="text"
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                        className="w-full rounded-md border border-black/15 bg-white px-3 py-1.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#111111] mb-1">
                        Sign-Off Rationale / Instructions
                      </label>
                      <input
                        type="text"
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        placeholder="Optional directive for audit trail..."
                        className="w-full rounded-md border border-black/15 bg-white px-3 py-1.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                  </div>
                  {reviewError && <p className="text-xs text-red-700">{reviewError}</p>}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isSubmittingReview}
                      onClick={() => handleSignOff('APPROVED')}
                      className="px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      Approve &amp; Release
                    </button>
                    <button
                      type="button"
                      disabled={isSubmittingReview}
                      onClick={() => handleSignOff('AMENDED')}
                      className="px-4 py-2 text-xs font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      Amend &amp; Remand
                    </button>
                    <button
                      type="button"
                      disabled={isSubmittingReview}
                      onClick={() => handleSignOff('ESCALATED_COUNSEL')}
                      className="px-4 py-2 text-xs font-medium text-amber-900 bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      Escalate to Counsel
                    </button>
                    <button
                      type="button"
                      disabled={isSubmittingReview}
                      onClick={() => handleSignOff('REJECTED')}
                      className="px-4 py-2 text-xs font-medium text-red-800 bg-red-50 border border-red-200 hover:bg-red-100 rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      Reject &amp; Halt
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-amber-200/80 flex flex-wrap items-center gap-3 text-xs text-[#111111]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Disposition <span className="font-semibold">{activeRecord.reviewDecision}</span> recorded by{' '}
                    <span className="font-semibold">{activeRecord.reviewedBy}</span> at{' '}
                    <span className="font-mono tabular-nums">{activeRecord.reviewedAtUtc}</span>
                  </span>
                  {activeRecord.reviewNotes && (
                    <span className="text-[#555555]">— {activeRecord.reviewNotes}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Standardized YAML Audit Block */}
          <div className="p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-[#555555]" />
                <h3 className="text-xs font-semibold text-[#111111]">
                  Standardized Output Format (Immutable Audit Record)
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyYaml}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedYaml ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copied YAML
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy YAML
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadYaml}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .yaml
                </button>
              </div>
            </div>
            <pre className="p-4 rounded-xl bg-[#111111] text-white/90 text-xs font-mono leading-relaxed overflow-x-auto">
              {activeRecord.yamlOutput}
            </pre>
          </div>
        </section>
      )}
    </div>
  );
};
