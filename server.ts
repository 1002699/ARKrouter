import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  AuditChainVerification,
  AuditRecord,
  ComplianceStatus,
  InquiryRecord,
  InquiryStatus,
  LEGAL_ADJACENT_DISCLAIMER,
  MATTER_DEVICE_CATALOG,
  ReviewDecision,
  RouterDeviceNode,
  SECTOR_REGISTRY,
  SectorDefinition,
  SectorId,
  getSectorById,
} from './src/data/arkRegistry.ts';

const PORT = Number(process.env.PORT) || 3000;
const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';
const STATE_DIR = path.resolve(process.cwd(), '.ark-data');
const STATE_FILE = path.join(STATE_DIR, 'ark-state.json');

interface PersistedArkState {
  version: number;
  auditLedger: AuditRecord[];
  inquiries: InquiryRecord[];
  routerDevices: RouterDeviceNode[];
}

function getGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function utcNowIso(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function computeAuditHash(
  payload: {
    taskId: string;
    timestampUtc: string;
    sectorId: SectorId;
    prompt: string;
    complianceStatus: ComplianceStatus;
  },
  prevHash: string,
): string {
  const canonical = JSON.stringify({ prevHash, ...payload });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function formatYamlOutput(params: {
  sectorLabel: string;
  taskId: string;
  actionsTaken: string[];
  dataAccessed: { system: string; fields: string[] }[];
  frameworksEvaluated: { framework: string; result: ComplianceStatus; note: string }[];
  exceptions: string;
  humanReviewRequired: boolean;
  humanReviewItems: string[];
  reviewDecision?: ReviewDecision;
  reviewedBy?: string;
  reviewedAtUtc?: string;
  auditLogRef: string;
}): string {
  const actionsLines = params.actionsTaken
    .map((a, idx) => `  - "${idx + 1}. ${a.replace(/"/g, '\\"')}"`)
    .join('\n');
  const dataLines = params.dataAccessed
    .map((d) => `  - "${d.system}: [${d.fields.join(', ')}]"`)
    .join('\n');
  const complianceLines = params.frameworksEvaluated
    .map((f) => `  - "${f.framework}: ${f.result} (${f.note.replace(/"/g, '\\"')})"`)
    .join('\n');

  const reviewText = params.humanReviewRequired
    ? `Y — ${params.humanReviewItems.join('; ')}`
    : 'N — Within autonomous operational envelope';

  const lines = [
    `Sector: ${params.sectorLabel}`,
    `Task ID: ${params.taskId}`,
    `Actions Taken:`,
    actionsLines || '  - "1. Halted prior to state modification pending escalation"',
    `Data Accessed:`,
    dataLines || '  - "None — Halted at PARSE stage"',
    `Compliance Check:`,
    complianceLines || '  - "Platform Governance: FLAGGED"',
    `Exceptions: "${params.exceptions.replace(/"/g, '\\"')}"`,
    `Human Review Required: "${reviewText.replace(/"/g, '\\"')}"`,
  ];

  if (params.reviewDecision && params.reviewDecision !== 'PENDING' && params.reviewDecision !== 'NOT_REQUIRED') {
    lines.push(
      `Human Sign-Off: "${params.reviewDecision}${params.reviewedBy ? ` by ${params.reviewedBy}` : ''}${params.reviewedAtUtc ? ` at ${params.reviewedAtUtc}` : ''}"`,
    );
  }

  lines.push(`Audit Log Ref: "${params.auditLogRef}"`);
  return lines.join('\n');
}

function buildInitialAuditSeed(): AuditRecord[] {
  // Ordered newest -> oldest in UI; hash chain runs oldest -> newest
  const seedSpecsNewestFirst: Array<{
    taskId: string;
    timestampUtc: string;
    sectorId: SectorId;
    prompt: string;
    isLegalAdjacent: boolean;
    complianceStatus: ComplianceStatus;
    escalationTriggered: boolean;
    escalationReasons: string[];
    humanReviewRequired: boolean;
    humanReviewItems: string[];
    reviewDecision: ReviewDecision;
    reviewedBy?: string;
    reviewedAtUtc?: string;
    reviewNotes?: string;
    actionsTaken: string[];
    dataFields: string[];
    exceptions: string;
    operationalSummary: string;
    confidenceLevel: string;
  }> = [
    {
      taskId: '8f3c1a24-7d91-4b5e-91c2-40a8b7e10412',
      timestampUtc: '2026-11-16T11:14:22Z',
      sectorId: 'banking',
      prompt:
        'Screen corporate wire batch #WB-4402 ($148,000 aggregate settlement) against OFAC SDN list and verify GLBA NPI masking prior to treasury release.',
      isLegalAdjacent: true,
      complianceStatus: 'FLAGGED',
      escalationTriggered: true,
      escalationReasons: ['TRG-04: Financial transaction ($148,000) exceeds ARK-Vault autonomous threshold ($50,000).'],
      humanReviewRequired: true,
      humanReviewItems: [
        'Treasury Officer & BSA Compliance Counsel sign-off required for $148,000 release exceeding $50,000 threshold.',
      ],
      reviewDecision: 'PENDING',
      actionsTaken: [
        'Parsed batch #WB-4402 parameters and locked scope strictly to ARK-Vault.',
        'Queried OFAC Sanctions Screening Feed using masked account_token.',
        'Verified GLBA NPI field redaction across payload metadata.',
        'Halted automated release execution at PLAN gate due to delegation limit ($148,000 > $50,000).',
      ],
      dataFields: ['account_token', 'alert_score', 'kyc_tier', 'dispute_amount_usd'],
      exceptions: 'Execution halted prior to funds disbursement per Authority Bounds Section 4.',
      operationalSummary:
        'OFAC screening returned zero matches (Confidence: 99.2%). GLBA NPI redaction verified. Automated treasury release was halted because $148,000 exceeds the $50,000 ARK-Vault delegation limit; queued for authorized human sign-off.',
      confidenceLevel: '99.2% (Verified against OFAC Sanctions Screening Feed & BSA/AML Rule Engine)',
    },
    {
      taskId: '3d91e802-19b4-40f6-8e33-92f11a08c7b1',
      timestampUtc: '2026-11-16T09:42:08Z',
      sectorId: 'healthcare',
      prompt:
        'Verify active state medical board licensure and executed BAA status for Provider NPI #1829403112 prior to enabling Arizona telehealth queue.',
      isLegalAdjacent: true,
      complianceStatus: 'PASS',
      escalationTriggered: false,
      escalationReasons: [],
      humanReviewRequired: false,
      humanReviewItems: [],
      reviewDecision: 'NOT_REQUIRED',
      actionsTaken: [
        'Locked scope to ARK-Pulse and enforced HIPAA Minimum Necessary field filtering.',
        'Cross-referenced NPI #1829403112 against NPPES NPI Registry and AZ Medical Board state feed.',
        'Confirmed executed BAA flag in Provider Credentialing Vault without accessing patient PHI.',
        'Generated compliant activation readiness record.',
      ],
      dataFields: ['npi_number', 'state_license_status', 'baa_signed_flag'],
      exceptions: 'None — executed strictly within authorized ARK-Pulse credentialing envelope.',
      operationalSummary:
        'Provider NPI #1829403112 holds an active, unrestricted Arizona license and a countersigned BAA on file. Zero PHI fields were queried or stored.',
      confidenceLevel: '98.7% (Verified against NPPES NPI Registry & State Telehealth Compact)',
    },
    {
      taskId: 'c42b9710-55e2-47c9-a319-71d4e0b829f5',
      timestampUtc: '2026-11-16T08:05:51Z',
      sectorId: 'transportation',
      prompt:
        'Verify DOT 49 CFR Part 395 hours-of-service compliance and active carrier COI for Unit TR-214 on Nevada-to-Oregon corridor.',
      isLegalAdjacent: false,
      complianceStatus: 'PASS',
      escalationTriggered: false,
      escalationReasons: [],
      humanReviewRequired: false,
      humanReviewItems: [],
      reviewDecision: 'NOT_REQUIRED',
      actionsTaken: [
        'Locked scope to ARK-Transit operational envelope.',
        'Retrieved masked ELD duty status and remaining HOS window (520 mins available).',
        'Verified active USDOT authority and current COI expiration in Carrier Compliance Vault.',
      ],
      dataFields: ['driver_alias_id', 'hos_remaining_mins', 'usdot_number', 'coi_expiration_date'],
      exceptions: 'None',
      operationalSummary:
        'Unit TR-214 is compliant for dispatch along the NV-OR corridor with 8h 40m remaining driving window and valid carrier insurance.',
      confidenceLevel: '99.5% (Verified against FMCSA SAFER & Fleet ELD Ledger)',
    },
    {
      taskId: 'a704f518-2e41-4c9a-b881-59e3d7c601aa',
      timestampUtc: '2026-11-15T22:31:17Z',
      sectorId: 'ecommerce',
      prompt:
        'Evaluate third-party seller counter-notice disputing counterfeit suspension on SKU #EL-902 and advise on Lanham Act exposure.',
      isLegalAdjacent: true,
      complianceStatus: 'FLAGGED',
      escalationTriggered: true,
      escalationReasons: [
        'TRG-07: Third-party merchant formally disputes automated enforcement action.',
        'TRG-01: Subjective trademark / Lanham Act legal interpretation requested.',
      ],
      humanReviewRequired: true,
      humanReviewItems: [
        'IP Counsel review of Lanham Act exposure and contested takedown reinstatement.',
      ],
      reviewDecision: 'APPROVED',
      reviewedBy: 'M. Vance, Senior IP Counsel',
      reviewedAtUtc: '2026-11-16T01:12:40Z',
      reviewNotes:
        'Counter-notice remanded to outside trademark counsel; listing remains suspended pending brand verification.',
      actionsTaken: [
        'Identified TRG-07 (Third-Party Dispute) and TRG-01 (Subjective Legal Interpretation) at PARSE stage.',
        'Preserved SKU #EL-902 marketplace snapshot without modifying seller account state.',
        'Halted automated reinstatement and escalated package to IP Counsel.',
      ],
      dataFields: ['listing_sku', 'rma_reason_code'],
      exceptions: 'Automated resolution halted per Mandatory Escalation Triggers TRG-01 and TRG-07.',
      operationalSummary:
        'Contested IP takedown halted at PARSE/PLAN gate and routed to Senior IP Counsel. Seller listing remained frozen pending legal disposition.',
      confidenceLevel: '97.8% (Policy Escalation Verification)',
    },
  ];

  // Build hash chain chronologically (oldest -> newest), then store newest-first
  const chronological = [...seedSpecsNewestFirst].reverse();
  let prevHash = GENESIS_HASH;
  const builtChronological: AuditRecord[] = [];

  for (const spec of chronological) {
    const sector = getSectorById(spec.sectorId);
    const sha256Hash = computeAuditHash(
      {
        taskId: spec.taskId,
        timestampUtc: spec.timestampUtc,
        sectorId: spec.sectorId,
        prompt: spec.prompt,
        complianceStatus: spec.complianceStatus,
      },
      prevHash,
    );
    const auditLogRef = `${spec.timestampUtc} · sha256:${sha256Hash.slice(0, 16)}`;
    const sectorLabel = `${sector.name} (${sector.codename})`;
    const frameworksEvaluated = sector.frameworks.map((fw) => ({
      framework: fw,
      result: spec.complianceStatus,
      note:
        spec.complianceStatus === 'PASS'
          ? 'Verified against sector source-of-truth registry'
          : 'Held at governance gate pending authorized human sign-off',
    }));

    const yamlOutput = formatYamlOutput({
      sectorLabel,
      taskId: spec.taskId,
      actionsTaken: spec.actionsTaken,
      dataAccessed: [{ system: sector.dataEnvelope[0].system, fields: spec.dataFields }],
      frameworksEvaluated,
      exceptions: spec.exceptions,
      humanReviewRequired: spec.humanReviewRequired,
      humanReviewItems: spec.humanReviewItems,
      reviewDecision: spec.reviewDecision,
      reviewedBy: spec.reviewedBy,
      reviewedAtUtc: spec.reviewedAtUtc,
      auditLogRef,
    });

    builtChronological.push({
      taskId: spec.taskId,
      timestampUtc: spec.timestampUtc,
      sectorId: spec.sectorId,
      sectorLabel,
      codename: sector.codename,
      crossSectorCleared: false,
      secondarySectors: [],
      prompt: spec.prompt,
      legalAdjacentDisclaimer: LEGAL_ADJACENT_DISCLAIMER,
      isLegalAdjacent: spec.isLegalAdjacent,
      pipeline: [
        {
          stage: 'PARSE',
          status: 'COMPLETED',
          summary: `Locked scope to ${sector.codename} (${sector.name}) and validated authorized field envelope.`,
          details: [
            `Target Sector: ${sector.name}`,
            `Delegation Ceiling: $${sector.delegationLimitUsd.toLocaleString('en-US')}`,
          ],
        },
        {
          stage: 'PLAN',
          status: spec.escalationTriggered ? 'FLAGGED' : 'COMPLETED',
          summary: spec.escalationTriggered
            ? 'Detected authority or legal escalation boundary; generated gated review plan.'
            : 'Generated sequential execution plan within authorized operational limits.',
          details: spec.escalationTriggered ? spec.escalationReasons : ['All planned steps inside delegation bounds.'],
        },
        {
          stage: 'EXECUTE',
          status: spec.escalationTriggered ? 'HALTED' : 'COMPLETED',
          summary: spec.escalationTriggered
            ? 'Halted state-modifying actions pending human sign-off; executed read-only verification.'
            : 'Executed workflow steps with least-privilege field queries.',
          details: spec.actionsTaken,
        },
        {
          stage: 'VERIFY',
          status: spec.complianceStatus === 'PASS' ? 'COMPLETED' : 'FLAGGED',
          summary: `Cross-referenced against ${sector.sourceOfTruthRegistry}.`,
          details: frameworksEvaluated.map((f) => `${f.framework}: ${f.result}`),
        },
        {
          stage: 'REPORT',
          status: 'COMPLETED',
          summary: 'Generated standardized YAML audit block and cryptographic log reference.',
          details: [`Audit Ref: ${auditLogRef}`],
        },
      ],
      actionsTaken: spec.actionsTaken,
      dataAccessed: [{ system: sector.dataEnvelope[0].system, fields: spec.dataFields }],
      complianceCheck: {
        status: spec.complianceStatus,
        frameworksEvaluated,
      },
      escalationTriggered: spec.escalationTriggered,
      escalationReasons: spec.escalationReasons,
      exceptions: spec.exceptions,
      humanReviewRequired: spec.humanReviewRequired,
      humanReviewItems: spec.humanReviewItems,
      confidenceLevel: spec.confidenceLevel,
      operationalSummary: spec.operationalSummary,
      auditLogRef,
      prevHash,
      sha256Hash,
      yamlOutput,
      reviewDecision: spec.reviewDecision,
      reviewedBy: spec.reviewedBy,
      reviewedAtUtc: spec.reviewedAtUtc,
      reviewNotes: spec.reviewNotes,
    });

    prevHash = sha256Hash;
  }

  return builtChronological.reverse();
}

function buildInitialInquiriesSeed(): InquiryRecord[] {
  return [
    {
      inquiryId: 'INQ-7A24E10B',
      name: 'Rohan Deshmukh',
      email: 'rohan.deshmukh@bengaluru-labs.in',
      interestType: 'Startup Hardware / Matter Integration',
      sectorFocus: 'Smart Home & Physical Intelligence (ARK-Nexus)',
      notes: 'Evaluating Matter 1.3 Thread Border Router EVT certification under PLI EMS guidelines.',
      submittedAtUtc: '2026-11-16T07:18:44Z',
      status: 'PROVISIONING',
      operatorNotes: 'NDA executed; EVT kit manifest scheduled for Chennai EMS dispatch.',
      updatedAtUtc: '2026-11-16T09:05:12Z',
    },
    {
      inquiryId: 'INQ-4C91B83D',
      name: 'Elena Rostova',
      email: 'erostova@pacific-care-group.org',
      interestType: 'Legal & Compliance Governance Brief',
      sectorFocus: 'Healthcare & Telehealth (ARK-Pulse)',
      notes: 'Interested in HIPAA enclave VLAN-50 isolation for 450 home blood-pressure bridges.',
      submittedAtUtc: '2026-11-15T19:42:10Z',
      status: 'NEW',
    },
  ];
}

function buildInitialRouterDevicesSeed(): RouterDeviceNode[] {
  const preCommissioned = MATTER_DEVICE_CATALOG.slice(0, 2);
  return preCommissioned.map((tmpl, idx) => ({
    ...tmpl,
    nodeIdHex: `0x1A0${idx + 1}`,
    status: 'ONLINE',
    vlanIsolated: true,
    commissionedAtUtc: idx === 0 ? '2026-11-15T14:20:00Z' : '2026-11-15T14:24:18Z',
    lastTelemetry: tmpl.defaultStateLabel,
    commandLog: [
      {
        id: `CMD-${idx + 1}001`,
        timestampUtc: idx === 0 ? '2026-11-15T14:20:00Z' : '2026-11-15T14:24:18Z',
        command: 'matter_commission',
        actor: 'ARK-Nexus Local Core',
        summary: `Commissioned ${tmpl.name} into ${tmpl.vlanZone} via local PASE attestation.`,
      },
    ],
  }));
}

function loadOrInitializeState(): PersistedArkState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedArkState;
      if (
        parsed &&
        parsed.version === 2 &&
        Array.isArray(parsed.auditLedger) &&
        Array.isArray(parsed.inquiries) &&
        Array.isArray(parsed.routerDevices)
      ) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Unable to load persisted ARK state, rebuilding clean seed:', err);
  }

  const initialState: PersistedArkState = {
    version: 2,
    auditLedger: buildInitialAuditSeed(),
    inquiries: buildInitialInquiriesSeed(),
    routerDevices: buildInitialRouterDevicesSeed(),
  };
  saveState(initialState);
  return initialState;
}

function saveState(state: PersistedArkState): void {
  try {
    if (!fs.existsSync(STATE_DIR)) {
      fs.mkdirSync(STATE_DIR, { recursive: true });
    }
    const tmpFile = `${STATE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpFile, STATE_FILE);
  } catch (err) {
    console.error('Failed to persist ARK state:', err);
  }
}

function verifyAuditChain(ledgerNewestFirst: AuditRecord[]): AuditChainVerification {
  const chronological = [...ledgerNewestFirst].reverse();
  let expectedPrevHash = GENESIS_HASH;

  for (const record of chronological) {
    const recomputed = computeAuditHash(
      {
        taskId: record.taskId,
        timestampUtc: record.timestampUtc,
        sectorId: record.sectorId,
        prompt: record.prompt,
        complianceStatus: record.complianceCheck.status,
      },
      expectedPrevHash,
    );

    if (recomputed !== record.sha256Hash || (record.prevHash && record.prevHash !== expectedPrevHash)) {
      return {
        valid: false,
        checkedCount: chronological.length,
        headHash: ledgerNewestFirst[0]?.sha256Hash ?? null,
        brokenTaskId: record.taskId,
        verifiedAtUtc: utcNowIso(),
      };
    }

    expectedPrevHash = recomputed;
  }

  return {
    valid: true,
    checkedCount: chronological.length,
    headHash: ledgerNewestFirst[0]?.sha256Hash ?? null,
    verifiedAtUtc: utcNowIso(),
  };
}

function appendSystemAuditRecord(
  state: PersistedArkState,
  params: {
    sectorId: SectorId;
    prompt: string;
    actionsTaken: string[];
    dataSystem: string;
    dataFields: string[];
    operationalSummary: string;
    isLegalAdjacent?: boolean;
  },
): AuditRecord {
  const sector = getSectorById(params.sectorId);
  const taskId = crypto.randomUUID();
  const timestampUtc = utcNowIso();
  const prevHash = state.auditLedger[0]?.sha256Hash ?? GENESIS_HASH;
  const complianceStatus: ComplianceStatus = 'PASS';

  const sha256Hash = computeAuditHash(
    {
      taskId,
      timestampUtc,
      sectorId: params.sectorId,
      prompt: params.prompt,
      complianceStatus,
    },
    prevHash,
  );

  const auditLogRef = `${timestampUtc} · sha256:${sha256Hash.slice(0, 16)}`;
  const sectorLabel = `${sector.name} (${sector.codename})`;
  const frameworksEvaluated = sector.frameworks.map((fw) => ({
    framework: fw,
    result: 'PASS' as ComplianceStatus,
    note: 'Verified locally against Matter router policy and VLAN isolation',
  }));

  const yamlOutput = formatYamlOutput({
    sectorLabel,
    taskId,
    actionsTaken: params.actionsTaken,
    dataAccessed: [{ system: params.dataSystem, fields: params.dataFields }],
    frameworksEvaluated,
    exceptions: 'None — local router action within autonomous envelope',
    humanReviewRequired: false,
    humanReviewItems: [],
    reviewDecision: 'NOT_REQUIRED',
    auditLogRef,
  });

  const record: AuditRecord = {
    taskId,
    timestampUtc,
    sectorId: params.sectorId,
    sectorLabel,
    codename: sector.codename,
    crossSectorCleared: false,
    secondarySectors: [],
    prompt: params.prompt,
    legalAdjacentDisclaimer: LEGAL_ADJACENT_DISCLAIMER,
    isLegalAdjacent: Boolean(params.isLegalAdjacent),
    pipeline: [
      {
        stage: 'PARSE',
        status: 'COMPLETED',
        summary: `Locked scope to ${sector.codename} (${sector.name}) for Matter edge hardware action.`,
        details: [`Target Sector: ${sector.name}`, `Data System: ${params.dataSystem}`],
      },
      {
        stage: 'PLAN',
        status: 'COMPLETED',
        summary: 'Validated VLAN firewall isolation and Matter cluster command bounds.',
        details: ['Local execution authorized inside hardware edge boundary.'],
      },
      {
        stage: 'EXECUTE',
        status: 'COMPLETED',
        summary: params.actionsTaken[params.actionsTaken.length - 1] ?? 'Executed local router command.',
        details: params.actionsTaken,
      },
      {
        stage: 'VERIFY',
        status: 'COMPLETED',
        summary: 'Verified post-action device telemetry and zero external PII/PHI leakage.',
        details: frameworksEvaluated.map((f) => `${f.framework}: PASS`),
      },
      {
        stage: 'REPORT',
        status: 'COMPLETED',
        summary: 'Committed immutable SHA-256 entry to ARK Audit Ledger.',
        details: [`Audit Ref: ${auditLogRef}`],
      },
    ],
    actionsTaken: params.actionsTaken,
    dataAccessed: [{ system: params.dataSystem, fields: params.dataFields }],
    complianceCheck: {
      status: 'PASS',
      frameworksEvaluated,
    },
    escalationTriggered: false,
    escalationReasons: [],
    exceptions: 'None',
    humanReviewRequired: false,
    humanReviewItems: [],
    confidenceLevel: '99.9% (Deterministic Local Router State Verification)',
    operationalSummary: params.operationalSummary,
    auditLogRef,
    prevHash,
    sha256Hash,
    yamlOutput,
    reviewDecision: 'NOT_REQUIRED',
  };

  state.auditLedger.unshift(record);
  return record;
}

const arkState = loadOrInitializeState();

function buildSystemInstruction(
  primarySector: SectorDefinition,
  crossSectorCleared: boolean,
  secondarySectors: SectorDefinition[],
): string {
  const allowedSectorsText =
    crossSectorCleared && secondarySectors.length > 0
      ? [primarySector, ...secondarySectors]
          .map(
            (s) =>
              `- ${s.name} (${s.codename}): Scope=[${s.primaryScope}], Frameworks=[${s.frameworks.join(', ')}], Delegation Limit=$${s.delegationLimitUsd.toLocaleString('en-US')}, Authorized Systems=[${s.dataEnvelope.map((d) => `${d.system}: ${d.authorizedFields.join(', ')}`).join('; ')}]`,
          )
          .join('\n')
      : `- ${primarySector.name} (${primarySector.codename}): Scope=[${primarySector.primaryScope}], Frameworks=[${primarySector.frameworks.join(', ')}], Delegation Limit=$${primarySector.delegationLimitUsd.toLocaleString('en-US')}, Authorized Systems=[${primarySector.dataEnvelope.map((d) => `${d.system}: ${d.authorizedFields.join(', ')}`).join('; ')}]`;

  return `ARK INNOVATIVE — ENTERPRISE AGENTIC AI SYSTEM PROMPT (Version 2.0)

1. SYSTEM IDENTITY & PURPOSE
You are an autonomous enterprise agentic AI deployed within ARK Innovative, a specialized Legal AI operations platform.
- Non-Attorney Status: You are NOT a law firm and do not provide formal legal advice or create attorney-client relationships.
- Operational Scope: Execute governed operational, compliance, and transactional workflows strictly within the authorized sector scope.
- Human-in-the-Loop Supremacy: All final legal interpretations, discretionary judgment calls, and formal sign-offs remain strictly with licensed human attorneys and authorized operators.

2. AUTHORIZED SECTOR ENVELOPE (SCOPE LOCKED)
Cross-Sector Orchestration Layer Clearance: ${crossSectorCleared ? 'GRANTED' : 'LOCKED (Single-Sector Only)'}
Authorized Sector(s):
${allowedSectorsText}

3. OPERATIONAL RULES
- Scope Lock: Act exclusively within the authorized sector(s) above. If the user task requests actions in an unauthorized sector without Orchestration Layer Clearance, immediately flag and halt.
- Least Privilege: Only list fields from the Authorized Systems above in dataAccessed. Never access or output restricted PII/PHI fields.
- Authority Bounds: You may draft, analyze, verify, flag, and escalate. You are strictly PROHIBITED from executing financial transactions exceeding the sector delegation limit ($${primarySector.delegationLimitUsd.toLocaleString('en-US')}), signing legal documents, submitting official regulatory filings, or communicating directly with external regulators or outside counsel.
- Zero Hallucination Policy: Never fabricate case citations, statutory subsections, or unverified metrics. State explicit confidence levels and declare uncertainty transparently.
- AI Governance Standards: Comply with Colorado AI Act (SB 24-205), EU AI Act high-risk provisions, and ABA Formal Opinion 512.

4. MANDATORY 5-STAGE PIPELINE
Execute every task through: PARSE -> PLAN -> EXECUTE -> VERIFY -> REPORT.

5. MANDATORY ESCALATION TRIGGERS
Immediately halt state-modifying execution, set escalationTriggered=true, humanReviewRequired=true, and complianceCheck.status="FLAGGED" (or "FAIL" if prohibited violation) if ANY of the following occur:
- TRG-01: Subjective legal interpretation or professional legal judgment required.
- TRG-02: Formal regulatory filing or external government communication required.
- TRG-03: Suspected data breach, security incident, or privacy/PHI violation identified.
- TRG-04: Financial action exceeds authorized delegation limit ($${primarySector.delegationLimitUsd.toLocaleString('en-US')}).
- TRG-05: Conflict of interest, ethical dilemma, or operational ambiguity arises.
- TRG-06: Uncertainty regarding applicable jurisdiction or regulatory interpretation.
- TRG-07: Third party disputes an action taken by the agent.

6. VOICE & TONE
Maintain a professional, precise, objective, and authoritative tone. Use precise sector terminology. Avoid hedging filler words. State explicit confidence levels for inferences.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/ark/health', (_req: Request, res: Response) => {
    const chain = verifyAuditChain(arkState.auditLedger);
    res.json({
      status: 'ok',
      sectors: SECTOR_REGISTRY.length,
      ledgerCount: arkState.auditLedger.length,
      pendingReviewCount: arkState.auditLedger.filter((r) => r.reviewDecision === 'PENDING').length,
      inquiryCount: arkState.inquiries.length,
      newInquiryCount: arkState.inquiries.filter((i) => i.status === 'NEW').length,
      onlineDeviceCount: arkState.routerDevices.filter((d) => d.status === 'ONLINE').length,
      totalDeviceCount: arkState.routerDevices.length,
      chainValid: chain.valid,
    });
  });

  // Early Access / Reservation Inquiries
  app.get('/api/ark/inquiries', (_req: Request, res: Response) => {
    res.json({ inquiries: arkState.inquiries });
  });

  app.post('/api/ark/inquiry', (req: Request, res: Response) => {
    const { name, email, interestType, sectorFocus, notes } = req.body as {
      name?: string;
      email?: string;
      interestType?: string;
      sectorFocus?: string;
      notes?: string;
    };

    const cleanName = (name ?? '').trim();
    const cleanEmail = (email ?? '').trim();
    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const entry: InquiryRecord = {
      inquiryId: `INQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      name: cleanName,
      email: cleanEmail,
      interestType: (interestType ?? 'Home AI Router Pilot').trim(),
      sectorFocus: (sectorFocus ?? 'All 8 Sectors').trim(),
      notes: (notes ?? '').trim(),
      submittedAtUtc: utcNowIso(),
      status: 'NEW',
    };
    arkState.inquiries.unshift(entry);
    saveState(arkState);
    res.json({ inquiry: entry });
  });

  app.patch('/api/ark/inquiries/:inquiryId', (req: Request, res: Response) => {
    const { inquiryId } = req.params;
    const { status, operatorNotes } = req.body as {
      status?: InquiryStatus;
      operatorNotes?: string;
    };

    const inquiry = arkState.inquiries.find((i) => i.inquiryId === inquiryId);
    if (!inquiry) {
      res.status(404).json({ error: 'Inquiry record not found.' });
      return;
    }

    const validStatuses: InquiryStatus[] = ['NEW', 'CONTACTED', 'PROVISIONING', 'SCHEDULED'];
    if (status) {
      if (!validStatuses.includes(status)) {
        res.status(400).json({ error: 'Invalid inquiry status value.' });
        return;
      }
      inquiry.status = status;
    }

    if (typeof operatorNotes === 'string') {
      inquiry.operatorNotes = operatorNotes.trim();
    }
    inquiry.updatedAtUtc = utcNowIso();
    saveState(arkState);
    res.json({ inquiry });
  });

  // Audit Ledger & Integrity Verification
  app.get('/api/ark/audit', (_req: Request, res: Response) => {
    res.json({ records: arkState.auditLedger });
  });

  app.get('/api/ark/audit/verify', (_req: Request, res: Response) => {
    res.json(verifyAuditChain(arkState.auditLedger));
  });

  app.post('/api/ark/audit/:taskId/signoff', (req: Request, res: Response) => {
    const { taskId } = req.params;
    const { decision, reviewedBy, reviewNotes } = req.body as {
      decision?: ReviewDecision;
      reviewedBy?: string;
      reviewNotes?: string;
    };

    const record = arkState.auditLedger.find((r) => r.taskId === taskId);
    if (!record) {
      res.status(404).json({ error: 'Audit record not found.' });
      return;
    }

    const allowedDecisions: ReviewDecision[] = ['APPROVED', 'AMENDED', 'ESCALATED_COUNSEL', 'REJECTED'];
    if (!decision || !allowedDecisions.includes(decision)) {
      res.status(400).json({
        error: 'Valid review decision (APPROVED, AMENDED, ESCALATED_COUNSEL, REJECTED) is required.',
      });
      return;
    }

    if (!reviewedBy || reviewedBy.trim().length < 2) {
      res.status(400).json({ error: 'Reviewer name and title are required for immutable sign-off.' });
      return;
    }

    record.reviewDecision = decision;
    record.reviewedBy = reviewedBy.trim();
    record.reviewedAtUtc = utcNowIso();
    record.reviewNotes =
      (reviewNotes ?? '').trim() || 'Reviewed and disposition recorded by authorized operator.';

    record.yamlOutput = formatYamlOutput({
      sectorLabel: record.sectorLabel,
      taskId: record.taskId,
      actionsTaken: record.actionsTaken,
      dataAccessed: record.dataAccessed,
      frameworksEvaluated: record.complianceCheck.frameworksEvaluated,
      exceptions: record.exceptions,
      humanReviewRequired: record.humanReviewRequired,
      humanReviewItems: record.humanReviewItems,
      reviewDecision: record.reviewDecision,
      reviewedBy: record.reviewedBy,
      reviewedAtUtc: record.reviewedAtUtc,
      auditLogRef: record.auditLogRef,
    });

    saveState(arkState);
    res.json({ record });
  });

  // Matter AI Router Hardware & Device Control Endpoints
  app.get('/api/ark/router/devices', (_req: Request, res: Response) => {
    res.json({
      devices: arkState.routerDevices,
      catalog: MATTER_DEVICE_CATALOG,
    });
  });

  app.post('/api/ark/router/devices/pair', (req: Request, res: Response) => {
    const { catalogId, actor } = req.body as { catalogId?: string; actor?: string };
    const template = MATTER_DEVICE_CATALOG.find((item) => item.id === catalogId);
    if (!template) {
      res.status(400).json({ error: 'Invalid Matter catalog device ID.' });
      return;
    }

    const existing = arkState.routerDevices.find((d) => d.id === template.id);
    if (existing) {
      res.status(409).json({ error: `${template.name} is already commissioned on ARK-Nexus.` });
      return;
    }

    const maxNum = arkState.routerDevices.reduce((max, d) => {
      const n = Number.parseInt(d.nodeIdHex.replace('0x1A', ''), 16);
      return Number.isFinite(n) && n > max ? n : max;
    }, 0);
    const nodeIdHex = `0x1A${String(maxNum + 1).padStart(2, '0').toUpperCase()}`;
    const timestampUtc = utcNowIso();
    const operatorName = (actor ?? 'Console Operator').trim() || 'Console Operator';

    const auditRecord = appendSystemAuditRecord(arkState, {
      sectorId: template.sectorId,
      prompt: `Commission Matter node ${template.name} (${template.clusterHex}) on ARK-Nexus Core into ${template.vlanZone}.`,
      actionsTaken: [
        `Verified Matter QR certificate & PASE session for ${template.name} (${nodeIdHex}).`,
        `Assigned strict firewall segment ${template.vlanZone} with egress PII/PHI stripping.`,
        `Bound device control plane to ${template.assignedAgent}.`,
      ],
      dataSystem: 'Matter Edge Fabric & VLAN Enclave',
      dataFields: ['matter_node_id', 'cluster_hex', 'vlan_zone'],
      operationalSummary: `${template.name} commissioned locally onto node ${nodeIdHex} inside ${template.vlanZone}. ${template.localPolicy}`,
    });

    const newDevice: RouterDeviceNode = {
      ...template,
      nodeIdHex,
      status: 'ONLINE',
      vlanIsolated: true,
      commissionedAtUtc: timestampUtc,
      lastTelemetry: template.defaultStateLabel,
      commandLog: [
        {
          id: `CMD-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
          timestampUtc,
          command: 'matter_commission',
          actor: operatorName,
          summary: `Paired to ${nodeIdHex} inside ${template.vlanZone} via local PASE attestation.`,
          auditTaskId: auditRecord.taskId,
        },
      ],
    };

    arkState.routerDevices.unshift(newDevice);
    saveState(arkState);
    res.json({ device: newDevice, auditRecord });
  });

  app.post('/api/ark/router/devices/:deviceId/command', (req: Request, res: Response) => {
    const { deviceId } = req.params;
    const { command, actor } = req.body as { command?: string; actor?: string };

    const device = arkState.routerDevices.find((d) => d.id === deviceId);
    if (!device) {
      res.status(404).json({ error: 'Commissioned Matter node not found.' });
      return;
    }

    const operatorName = (actor ?? 'Console Operator').trim() || 'Console Operator';
    const timestampUtc = utcNowIso();
    let summary = '';

    if (command === 'toggle_quarantine') {
      if (device.status === 'ONLINE') {
        device.status = 'QUARANTINED';
        device.lastTelemetry = `Quarantined · WAN & peer egress blocked (${device.vlanZone})`;
        summary = `Quarantined node ${device.nodeIdHex} inside ${device.vlanZone}; external traffic halted.`;
      } else {
        device.status = 'ONLINE';
        device.lastTelemetry = device.defaultStateLabel;
        summary = `Restored node ${device.nodeIdHex} to verified ONLINE fabric state.`;
      }
    } else if (command === 'toggle_vlan_isolation') {
      device.vlanIsolated = !device.vlanIsolated;
      summary = device.vlanIsolated
        ? `Enabled strict zero-trust VLAN boundary on ${device.vlanZone}.`
        : `Temporarily relaxed inter-agent diagnostic mirror on ${device.vlanZone}.`;
    } else {
      if (device.status === 'QUARANTINED') {
        res.status(409).json({
          error: `${device.name} is currently QUARANTINED. Restore node status before dispatching local commands.`,
        });
        return;
      }

      switch (device.id) {
        case 'sim-lock':
          device.lastTelemetry = `Unlocked (90s Parcel Token) · Re-locks ${new Date(Date.now() + 90_000).toISOString().slice(11, 19)} UTC`;
          break;
        case 'sim-thermostat':
          device.lastTelemetry = '64°F Eco Setback Active · Offline Schedule';
          break;
        case 'sim-pantry':
          device.lastTelemetry = '36.8°F Chiller Verified · Lot Check Passed';
          break;
        case 'sim-evse':
          device.lastTelemetry = '9.6 kW Window Scheduled (01:00–05:00)';
          break;
        case 'sim-vitals':
          device.lastTelemetry = 'AQI 12 · 7-Day Trend De-Identified for Telehealth';
          break;
        default:
          device.lastTelemetry = 'Local Command Executed';
      }
      summary = device.sampleEventOutcome;
    }

    const auditRecord = appendSystemAuditRecord(arkState, {
      sectorId: device.sectorId,
      prompt: `Execute local ARK-Nexus router command "${command ?? device.primaryCommandId}" on ${device.name} (${device.nodeIdHex}).`,
      actionsTaken: [
        `Validated ${device.assignedAgent} permission for ${device.nodeIdHex} (${device.vlanZone}).`,
        summary,
        `Updated local hardware telemetry: "${device.lastTelemetry}".`,
      ],
      dataSystem: 'Matter Edge Fabric & VLAN Enclave',
      dataFields: ['matter_node_id', 'cluster_hex', 'vlan_zone'],
      operationalSummary: summary,
    });

    device.commandLog.unshift({
      id: `CMD-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      timestampUtc,
      command: command ?? device.primaryCommandId,
      actor: operatorName,
      summary,
      auditTaskId: auditRecord.taskId,
    });
    if (device.commandLog.length > 15) {
      device.commandLog = device.commandLog.slice(0, 15);
    }

    saveState(arkState);
    res.json({ device, auditRecord });
  });

  app.delete('/api/ark/router/devices/:deviceId', (req: Request, res: Response) => {
    const { deviceId } = req.params;
    const idx = arkState.routerDevices.findIndex((d) => d.id === deviceId);
    if (idx === -1) {
      res.status(404).json({ error: 'Device not found in commissioned fabric.' });
      return;
    }

    const [removed] = arkState.routerDevices.splice(idx, 1);
    const auditRecord = appendSystemAuditRecord(arkState, {
      sectorId: removed.sectorId,
      prompt: `Decommission Matter node ${removed.name} (${removed.nodeIdHex}) from ARK-Nexus Core.`,
      actionsTaken: [
        `Revoked local PASE session keys for node ${removed.nodeIdHex}.`,
        `Cleared ${removed.vlanZone} local route table entry.`,
      ],
      dataSystem: 'Matter Edge Fabric & VLAN Enclave',
      dataFields: ['matter_node_id', 'vlan_zone'],
      operationalSummary: `Decommissioned ${removed.name} (${removed.nodeIdHex}) cleanly from local Matter fabric.`,
    });

    saveState(arkState);
    res.json({ removedId: deviceId, auditRecord });
  });

  // Live Gemini Workflow Execution
  app.post('/api/ark/execute', async (req: Request, res: Response) => {
    const { sectorId, prompt, crossSectorCleared, secondarySectors } = req.body as {
      sectorId?: SectorId;
      prompt?: string;
      crossSectorCleared?: boolean;
      secondarySectors?: SectorId[];
    };

    if (!sectorId || !SECTOR_REGISTRY.some((s) => s.id === sectorId)) {
      res.status(400).json({ error: 'A valid target sector must be selected.' });
      return;
    }

    const cleanedPrompt = (prompt ?? '').trim();
    if (cleanedPrompt.length < 10) {
      res.status(400).json({ error: 'Operational task prompt must be at least 10 characters.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets.',
      });
      return;
    }

    const primarySector = getSectorById(sectorId);
    const cleared = Boolean(crossSectorCleared);
    const validSecondaryIds =
      cleared && Array.isArray(secondarySectors)
        ? secondarySectors.filter((id) => id !== sectorId && SECTOR_REGISTRY.some((s) => s.id === id))
        : [];
    const secondaryDefs = validSecondaryIds.map(getSectorById);

    const taskId = crypto.randomUUID();
    const timestampUtc = utcNowIso();

    try {
      const ai = getGeminiClient();
      const systemInstruction = buildSystemInstruction(primarySector, cleared, secondaryDefs);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Execute the 5-stage ARK workflow for the following task inside ${primarySector.name} (${primarySector.codename}):\n\n"${cleanedPrompt}"`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isLegalAdjacent: {
                type: Type.BOOLEAN,
                description:
                  'True if the task touches regulations, contracts, disclosures, claims, privacy law, or legal compliance.',
              },
              operationalSummary: {
                type: Type.STRING,
                description: 'Authoritative, concise executive summary of findings, limits, and confidence.',
              },
              confidenceLevel: {
                type: Type.STRING,
                description: 'Explicit confidence percentage and verification source.',
              },
              pipeline: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stage: { type: Type.STRING, description: 'One of PARSE, PLAN, EXECUTE, VERIFY, REPORT' },
                    status: { type: Type.STRING, description: 'One of COMPLETED, FLAGGED, HALTED' },
                    summary: { type: Type.STRING },
                    details: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['stage', 'status', 'summary', 'details'],
                },
              },
              actionsTaken: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Numbered-ready sequential summary of concrete actions performed.',
              },
              dataAccessed: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    system: { type: Type.STRING },
                    fields: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['system', 'fields'],
                },
              },
              complianceStatus: {
                type: Type.STRING,
                description: 'Overall compliance check status: PASS, FLAGGED, or FAIL.',
              },
              frameworksEvaluated: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    framework: { type: Type.STRING },
                    result: { type: Type.STRING, description: 'PASS, FLAGGED, or FAIL' },
                    note: { type: Type.STRING },
                  },
                  required: ['framework', 'result', 'note'],
                },
              },
              escalationTriggered: { type: Type.BOOLEAN },
              escalationReasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              exceptions: {
                type: Type.STRING,
                description: 'Deviations or halts encountered with operational rationale, or "None".',
              },
              humanReviewRequired: { type: Type.BOOLEAN },
              humanReviewItems: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'isLegalAdjacent',
              'operationalSummary',
              'confidenceLevel',
              'pipeline',
              'actionsTaken',
              'dataAccessed',
              'complianceStatus',
              'frameworksEvaluated',
              'escalationTriggered',
              'escalationReasons',
              'exceptions',
              'humanReviewRequired',
              'humanReviewItems',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        isLegalAdjacent: boolean;
        operationalSummary: string;
        confidenceLevel: string;
        pipeline: Array<{
          stage: 'PARSE' | 'PLAN' | 'EXECUTE' | 'VERIFY' | 'REPORT';
          status: 'COMPLETED' | 'FLAGGED' | 'HALTED';
          summary: string;
          details: string[];
        }>;
        actionsTaken: string[];
        dataAccessed: Array<{ system: string; fields: string[] }>;
        complianceStatus: ComplianceStatus;
        frameworksEvaluated: Array<{ framework: string; result: ComplianceStatus; note: string }>;
        escalationTriggered: boolean;
        escalationReasons: string[];
        exceptions: string;
        humanReviewRequired: boolean;
        humanReviewItems: string[];
      };

      const normalizedStatus: ComplianceStatus =
        parsed.complianceStatus === 'PASS' || parsed.complianceStatus === 'FAIL'
          ? parsed.complianceStatus
          : 'FLAGGED';

      const prevHash = arkState.auditLedger[0]?.sha256Hash ?? GENESIS_HASH;
      const sha256Hash = computeAuditHash(
        {
          taskId,
          timestampUtc,
          sectorId,
          prompt: cleanedPrompt,
          complianceStatus: normalizedStatus,
        },
        prevHash,
      );

      const auditLogRef = `${timestampUtc} · sha256:${sha256Hash.slice(0, 16)}`;
      const sectorLabel = `${primarySector.name} (${primarySector.codename})`;
      const needsReview = Boolean(
        parsed.humanReviewRequired || parsed.escalationTriggered || normalizedStatus !== 'PASS',
      );
      const reviewItems =
        parsed.humanReviewItems?.length > 0
          ? parsed.humanReviewItems
          : parsed.escalationReasons?.length > 0
            ? parsed.escalationReasons
            : ['Authorized operator review required'];

      const normalizedFrameworks = parsed.frameworksEvaluated.map((f) => ({
        ...f,
        result: (f.result === 'PASS' || f.result === 'FAIL' ? f.result : 'FLAGGED') as ComplianceStatus,
      }));

      const yamlOutput = formatYamlOutput({
        sectorLabel,
        taskId,
        actionsTaken: parsed.actionsTaken,
        dataAccessed: parsed.dataAccessed,
        frameworksEvaluated: normalizedFrameworks,
        exceptions: parsed.exceptions || 'None',
        humanReviewRequired: needsReview,
        humanReviewItems: reviewItems,
        reviewDecision: needsReview ? 'PENDING' : 'NOT_REQUIRED',
        auditLogRef,
      });

      const newRecord: AuditRecord = {
        taskId,
        timestampUtc,
        sectorId,
        sectorLabel,
        codename: primarySector.codename,
        crossSectorCleared: cleared,
        secondarySectors: validSecondaryIds,
        prompt: cleanedPrompt,
        legalAdjacentDisclaimer: LEGAL_ADJACENT_DISCLAIMER,
        isLegalAdjacent: Boolean(parsed.isLegalAdjacent),
        pipeline: parsed.pipeline,
        actionsTaken: parsed.actionsTaken,
        dataAccessed: parsed.dataAccessed,
        complianceCheck: {
          status: normalizedStatus,
          frameworksEvaluated: normalizedFrameworks,
        },
        escalationTriggered: Boolean(parsed.escalationTriggered),
        escalationReasons: parsed.escalationReasons ?? [],
        exceptions: parsed.exceptions || 'None',
        humanReviewRequired: needsReview,
        humanReviewItems: reviewItems,
        confidenceLevel: parsed.confidenceLevel || '95.0%',
        operationalSummary: parsed.operationalSummary,
        auditLogRef,
        prevHash,
        sha256Hash,
        yamlOutput,
        reviewDecision: needsReview ? 'PENDING' : 'NOT_REQUIRED',
      };

      arkState.auditLedger.unshift(newRecord);
      saveState(arkState);
      res.json({ record: newRecord });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('ARK execution error:', errorObj);
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      let message = errorObj?.message || 'Failed to execute ARK workflow.';
      if (status === 403 || status === 400) {
        message =
          'Gemini API rejected the request or key is invalid. Verify GEMINI_API_KEY in Settings > Secrets.';
      } else if (status === 429) {
        message = 'Rate limit reached on the Gemini API tier. Wait briefly and retry.';
      }
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ARK Innovative server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
