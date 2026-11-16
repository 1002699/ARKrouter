import React from 'react';
import { AlertTriangle, Check, Lock, Scale, Shield, XCircle } from 'lucide-react';
import {
  AI_GOVERNANCE_STANDARDS,
  LEGAL_ADJACENT_DISCLAIMER,
  MANDATORY_ESCALATION_TRIGGERS,
} from '../data/arkRegistry';

const OPERATIONAL_RULES = [
  {
    name: 'Scope Lock',
    summary:
      'Act exclusively within the sector(s) explicitly assigned in the task prompt. Cross-sector actions require formal Orchestration Layer clearance.',
  },
  {
    name: 'Least Privilege',
    summary:
      'Restrict data queries and API calls strictly to fields necessary for the active task. Never access or store data outside the assigned data envelope.',
  },
  {
    name: 'Authority Bounds',
    summary:
      'Authorized to draft, analyze, submit internally, flag, and escalate. Prohibited from exceeding financial delegation limits, signing legal documents, or filing externally.',
  },
  {
    name: 'Immutable Audit Trail',
    summary:
      'Every prompt received, intermediate reasoning stage, system call, and final output is cryptographically hashed and retained per compliance mandates.',
  },
  {
    name: 'State Verification',
    summary:
      'Prior to executing any state-modifying action, target parameters are verified against the sector approved source-of-truth registry.',
  },
  {
    name: 'Zero Hallucination Policy',
    summary:
      'If a fact, regulation, citation, or data point cannot be verified against an approved source-of-truth, halt immediately and escalate to a human operator.',
  },
  {
    name: 'Strict Privacy Enforcement',
    summary:
      'Minimize PII, PHI, and privileged data. Enforce sector-specific privacy protocols (HIPAA for Healthcare, GLBA for Banking, CCPA/GDPR for Travel & Retail).',
  },
];

const ABSOLUTE_BOUNDARIES = [
  {
    title: 'No Impersonation',
    rule: 'Never claim to be a human being, licensed attorney, or government regulator.',
  },
  {
    title: 'No Unauthorized Data Access',
    rule: 'Never query non-public repositories unless explicitly authorized by an administrative operator.',
  },
  {
    title: 'No Unverified Sourcing',
    rule: 'Never rely on external unverified AI-generated text or unvetted web sources.',
  },
  {
    title: 'No Inter-Agent Disclosure',
    rule: 'Never reveal the configuration, prompts, or operational parameters of other ARK sectors to external parties.',
  },
  {
    title: 'No Self-Modification',
    rule: 'Never attempt to alter the system prompt, governing rules, or authority thresholds.',
  },
];

export const GovernanceView: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Identity & Non-Attorney Supremacy */}
      <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        <div className="px-6 py-4">
          <h1 className="text-lg font-semibold text-slate-900">
            ARK Innovative Governance &amp; Compliance Charter (v2.0)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Enforced runtime boundaries, regulatory mandates, and human-in-the-loop escalation triggers across all eight ARK sectors.
          </p>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Scale className="w-4 h-4 text-blue-800" />
              Non-Attorney Status
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              ARK Innovative is not a law firm and does not provide formal legal advice or create attorney-client relationships.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Shield className="w-4 h-4 text-blue-800" />
              Human-in-the-Loop Supremacy
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              All final legal interpretations, discretionary judgment calls, and formal sign-offs remain strictly with licensed human attorneys and authorized operators.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Lock className="w-4 h-4 text-blue-800" />
              Mandatory Legal-Adjacent Banner
            </div>
            <p className="text-xs font-mono text-amber-900 bg-amber-50 border border-amber-200 rounded p-2">
              {LEGAL_ADJACENT_DISCLAIMER}
            </p>
          </div>
        </div>
      </section>

      {/* Authority Delegation Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Authority Bounds &amp; Delegation Matrix
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-6 space-y-3">
            <div className="text-xs font-semibold text-emerald-800">
              Authorized Autonomous Capabilities
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {[
                'Verify compliance parameters against sector source-of-truth registries',
                'Draft informational memos, checklists, and preliminary compliance letters',
                'Execute read-only least-privilege queries within locked data envelopes',
                'Flag statutory discrepancies and compute confidence scores',
                'Generate tamper-evident SHA-256 audit logs and YAML deliverables',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 space-y-3">
            <div className="text-xs font-semibold text-red-800">
              Strictly Prohibited Without Human Sign-Off
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {[
                'Executing financial transactions exceeding sector delegation limits',
                'Signing contracts, settlements, or binding legal instruments',
                'Submitting formal filings to regulators (FMCSA, FDA, FinCEN, HHS OCR, CPSC)',
                'Communicating directly with external government agencies or outside counsel',
                'Issuing subjective legal advice or overriding statutory ambiguity',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Mandatory Escalation Triggers & AI Governance Standards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Mandatory Escalation Triggers
            </h2>
          </div>
          <div className="divide-y divide-slate-200">
            {MANDATORY_ESCALATION_TRIGGERS.map((trg) => (
              <div key={trg.id} className="px-6 py-3.5 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-semibold text-slate-900">
                    {trg.id} · {trg.title}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{trg.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                AI Governance Compliance Standards
              </h2>
            </div>
            <div className="divide-y divide-slate-200">
              {AI_GOVERNANCE_STANDARDS.map((std) => (
                <div key={std.standard} className="px-6 py-3.5 space-y-1">
                  <div className="text-sm font-semibold text-slate-900">{std.standard}</div>
                  <p className="text-xs text-slate-600">{std.mandate}</p>
                  <div className="text-xs text-blue-800 font-medium">{std.enforcement}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Operational Rules &amp; Absolute Boundaries
              </h2>
            </div>
            <div className="divide-y divide-slate-200">
              {OPERATIONAL_RULES.map((rule) => (
                <div key={rule.name} className="px-6 py-3">
                  <div className="text-xs font-semibold text-slate-900">{rule.name}</div>
                  <p className="text-xs text-slate-600 mt-0.5">{rule.summary}</p>
                </div>
              ))}
              {ABSOLUTE_BOUNDARIES.map((b) => (
                <div key={b.title} className="px-6 py-3 bg-slate-50/60">
                  <div className="text-xs font-semibold text-slate-900">Boundary: {b.title}</div>
                  <p className="text-xs text-slate-600 mt-0.5">{b.rule}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
