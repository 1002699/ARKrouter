import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronRight, Scale, ShieldCheck } from 'lucide-react';
import {
  bentoContainerVariants,
  bentoItemVariants,
  bentoViewport,
  sectionHeaderVariants,
} from './AppleMotion';
import {
  AI_GOVERNANCE_STANDARDS,
  LEGAL_ADJACENT_DISCLAIMER,
  MANDATORY_ESCALATION_TRIGGERS,
} from '../data/arkRegistry';

interface GovernanceTrustSectionProps {
  onOpenConsole: () => void;
}

const TRUST_PILLARS = [
  {
    id: 'scope-lock',
    label: '01 · Scope Lock',
    title: 'Strict separation between every sector agent.',
    explanation:
      'Your telehealth agent (ARK-Pulse) never sees retail history (ARK-Retail), and your grocery agent (ARK-Stock) never accesses banking credentials (ARK-Vault). Cross-sector tasks require explicit Orchestration Layer clearance.',
    detail: 'Hardware VLAN isolation inside the ARK AI Router enforces sector separation locally.',
  },
  {
    id: 'non-attorney',
    label: '02 · Human Supremacy',
    title: 'AI executes routine workflows. Humans hold final authority.',
    explanation:
      'ARK Innovative is an operations platform—not a law firm. Whenever a task requires legal interpretation, exceeds a spending limit, or involves an agency filing, execution pauses for licensed attorneys or authorized operators.',
    detail: LEGAL_ADJACENT_DISCLAIMER,
  },
  {
    id: 'zero-hallucination',
    label: '03 · Zero Guesswork',
    title: 'Every claim verified against approved sources.',
    explanation:
      'Route permits, FDA food lots, product recalls, clinician licenses, and financial compliance checks are cross-referenced against authoritative registries before any physical or financial step runs.',
    detail: 'Aligned with the Colorado AI Act, EU AI Act high-risk provisions, and ABA Formal Opinion 512.',
  },
  {
    id: 'audit-trail',
    label: '04 · Immutable Proof',
    title: 'Cryptographic audit log for every decision.',
    explanation:
      'Every prompt and automated action routed through your AI Router or enterprise dashboard generates a timestamped SHA-256 audit entry showing exactly what fields were accessed and who approved it.',
    detail: 'Standardized YAML audit output available to households and compliance officers.',
  },
];

export const GovernanceTrustSection: React.FC<GovernanceTrustSectionProps> = ({
  onOpenConsole,
}) => {
  const [activePillarId, setActivePillarId] = useState<string>(TRUST_PILLARS[0].id);

  const activePillar =
    TRUST_PILLARS.find((p) => p.id === activePillarId) ?? TRUST_PILLARS[0];

  return (
    <section id="governance" className="py-24 lg:py-32 bg-[#F5F5F7] border-t border-black/[0.06]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <motion.div
          variants={sectionHeaderVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="text-center max-w-3xl mx-auto space-y-4"
        >
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#555555]">
            Privacy &amp; Human Governance
          </p>
          <div className="w-12 h-px bg-[#111111]/25 mx-auto" aria-hidden="true" />
          <h2 className="text-4xl sm:text-5xl font-normal tracking-[-0.015em] text-[#111111] [text-wrap:balance]">
            Privacy isn&rsquo;t a promise. It&rsquo;s enforced at the router.
          </h2>
          <p className="text-lg text-[#555555] leading-relaxed">
            Every autonomous action runs inside strict legal and safety boundaries—with mandatory human sign-off whenever stakes rise.
          </p>
        </motion.div>

        <motion.div
          variants={bentoContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <motion.div variants={bentoItemVariants} className="lg:col-span-5 space-y-2.5">
            {TRUST_PILLARS.map((pillar) => {
              const isSelected = pillar.id === activePillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActivePillarId(pillar.id)}
                  className={`w-full text-left px-5 py-4 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-4 ${
                    isSelected
                      ? 'bg-[#111111] border-[#111111] text-white shadow-sm'
                      : 'bg-white border-black/[0.06] text-[#111111] hover:border-black/20'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-mono ${
                        isSelected ? 'text-white/65' : 'text-[#555555]'
                      }`}
                    >
                      {pillar.label}
                    </div>
                    <div className="text-sm font-medium mt-0.5">{pillar.title}</div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-white/70' : 'text-[#555555]'
                    }`}
                  />
                </button>
              );
            })}
          </motion.div>

          <motion.div
            variants={bentoItemVariants}
            className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-10 space-y-6 border border-black/[0.08]"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-mono tracking-wider uppercase text-[#555555]">
                <Scale className="w-4 h-4 text-[#111111]" />
                <span>{activePillar.label}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#111111]">
                {activePillar.title}
              </h3>
              <p className="text-base text-[#555555] leading-relaxed">
                {activePillar.explanation}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] text-xs font-medium text-[#111111]">
              {activePillar.detail}
            </div>

            <div className="pt-4 border-t border-black/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-5">
              {AI_GOVERNANCE_STANDARDS.map((std) => (
                <div key={std.standard} className="space-y-1">
                  <div className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{std.standard}</span>
                  </div>
                  <p className="text-xs text-[#555555] leading-relaxed">{std.enforcement}</p>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-black/[0.08] flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-[#555555] max-w-md">
                Triggers {MANDATORY_ESCALATION_TRIGGERS.map((t) => t.id).join(', ')} halt execution automatically for human review.
              </div>
              <button
                type="button"
                onClick={onOpenConsole}
                className="text-xs font-semibold text-[#111111] hover:underline whitespace-nowrap shrink-0"
              >
                Open Operator &amp; Audit Console &rsaquo;
              </button>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};
