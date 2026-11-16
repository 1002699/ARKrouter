import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronRight,
  Cpu,
  Factory,
  FileCheck2,
  Layers,
  Lock,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  bentoContainerVariants,
  bentoItemVariants,
  bentoViewport,
  sectionHeaderVariants,
} from './AppleMotion';

type MfgTab = 'ems' | 'rfq' | 'workflow';

const STRATEGIC_PILLARS = [
  {
    id: 'offline-edge',
    title: 'Zero Cloud Dependency',
    subtitle: 'Local Matter 1.3 Execution',
    description:
      'Legacy smart devices break when ISP connectivity drops and lock routines behind paid vendor clouds. Running Matter 1.3 and Thread locally on the AI Router keeps automations, locks, and sensor rules responsive offline.',
    icon: <WifiOff className="w-5 h-5 text-[#111111]" />,
  },
  {
    id: 'zero-trust-vlan',
    title: 'Zero-Trust PII / PHI Isolation',
    subtitle: 'Hardware-Enforced VLANs',
    description:
      'On-device inference keeps raw voice, camera, lock logs, and health vitals inside the home. Strict VLAN separation mathematically isolates ARK-Pulse health data from ARK-Vault financial ledgers and ARK-Retail order histories.',
    icon: <Lock className="w-5 h-5 text-[#111111]" />,
  },
  {
    id: 'unified-layer',
    title: 'Unified Multi-Sector Layer',
    subtitle: 'One Operational Hub',
    description:
      'Instead of juggling 10 to 20 disconnected apps for thermostats, EV chargers, groceries, banking, and telehealth, one edge gateway coordinates daily logistics with a single local interface.',
    icon: <Layers className="w-5 h-5 text-[#111111]" />,
  },
  {
    id: 'human-gated',
    title: 'Human-Gated Legal Safeguards',
    subtitle: 'Mandatory Escalation Bounds',
    description:
      'Routine tasks—off-peak EV charging or eco-thermostat setbacks—execute autonomously, while financial thresholds, medical data exports, and warranty claims halt for human attorney or operator verification.',
    icon: <ShieldCheck className="w-5 h-5 text-[#111111]" />,
  },
];

const INDIAN_EMS_PARTNERS = [
  {
    name: 'Syrma SGS Technology',
    tier: 'Tier-1 Multi-Sector EMS',
    focus: 'Industrial electronics, RFID, IoT hardware & multi-layer PCBA',
    fit: 'Ideal for high-density AI Router carrier boards, RF modules (Wi-Fi/Thread), and multi-layer SMT assembly.',
  },
  {
    name: 'Dixon Technologies',
    tier: 'High-Volume Consumer & Telecom EMS',
    focus: 'Mass-scale telecom hardware, set-top gateways & smart devices',
    fit: 'Benchmark partner for PLI-backed national consumer scale once router NPI validation completes.',
  },
  {
    name: 'Kaynes Technology',
    tier: 'Mission-Critical & Certified EMS',
    focus: 'ISO 13485 (Medical), IATF 16949 (Auto) & AS9100 box builds',
    fit: 'Essential when integrating ARK-Pulse health bridges or ARK-Transit fleet telemetry hardware under strict certification.',
  },
  {
    name: 'Karkhana.io / Zetwerk',
    tier: 'Platform-Based Startup EMS',
    focus: 'Prototype-to-pilot ("missing middle") SMT, sourcing & box build',
    fit: 'Built for hardware startups bridging 50–500 unit NPI pilot batches with integrated AVL component sourcing.',
  },
];

const RFQ_PACKAGE_ITEMS = [
  {
    code: 'PKG-01',
    title: 'Bill of Materials (BOM) & Approved Vendor List (AVL)',
    detail:
      'Complete component list with multi-sourced silicon alternates and AVL tolerances to mitigate semiconductor lead-time bottlenecks.',
  },
  {
    code: 'PKG-02',
    title: 'Gerber Files & ODB++ Layout Packages',
    detail:
      'High-density PCB layout files tuned for automated surface-mount technology (SMT) and fine-pitch placement on compact edge-compute boards.',
  },
  {
    code: 'PKG-03',
    title: 'DFM & DFT Thermal Envelope Reviews',
    detail:
      'Design for Manufacturing and Design for Test documentation validating passive cooling around the onboard AI neural processor and RF shields.',
  },
  {
    code: 'PKG-04',
    title: 'FCC Part 15, UL / ETL & CISA IoT Compliance Specs',
    detail:
      'Pre-compliance test plans so Indian EMS partners embed RF, electrical safety, and signed firmware flashing directly into end-of-line fixtures.',
  },
];

const ENGAGEMENT_STEPS = [
  {
    step: '01',
    title: 'NDA & Feasibility Review',
    summary:
      'Submit architectural specs, BOM targets, and RF requirements to platform aggregators (Karkhana.io / Zetwerk) or Tier-1 EMS engineering teams (Syrma SGS / Dixon) to audit component lead times and cost.',
  },
  {
    step: '02',
    title: 'Prototyping & NPI Pilot Build (50–500 Units)',
    summary:
      'Produce an initial engineering batch to validate Matter 1.3 stack flashing, NPU thermal dissipation, Automated Optical Inspection (AOI), and X-ray BGA solder verification.',
  },
  {
    step: '03',
    title: 'Volume Production & PLI Supply Chain Scale',
    summary:
      'Transition proven test fixtures to full box-build assembly in India leveraging domestic component ecosystems and Production-Linked Incentive (PLI) manufacturing frameworks.',
  },
];

export const ManufacturingBlueprintSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MfgTab>('ems');
  const [selectedEmsIdx, setSelectedEmsIdx] = useState<number>(0);

  const activeEms = INDIAN_EMS_PARTNERS[selectedEmsIdx] ?? INDIAN_EMS_PARTNERS[0];

  return (
    <section id="manufacturing" className="py-24 lg:py-32 bg-white border-t border-black/[0.06]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Centered Header */}
        <motion.div
          variants={sectionHeaderVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="text-center max-w-3xl mx-auto space-y-4"
        >
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#555555]">
            Strategic Edge Value &amp; Made in India Manufacturing
          </p>
          <div className="w-12 h-px bg-[#111111]/25 mx-auto" aria-hidden="true" />
          <h2 className="text-4xl sm:text-5xl font-normal tracking-[-0.015em] text-[#111111] [text-wrap:balance]">
            Why sovereign edge hardware—and how we build it in India.
          </h2>
          <p className="text-lg text-[#555555] leading-relaxed">
            Every ARK AI Router is engineered for local autonomy and manufactured in India through established EMS partnerships under domestic Production-Linked Incentive (PLI) frameworks.
          </p>
        </motion.div>

        {/* Part 1: 4-Card Strategic Value Bento Grid */}
        <motion.div
          variants={bentoContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {STRATEGIC_PILLARS.map((item) => (
            <motion.div
              key={item.id}
              variants={bentoItemVariants}
              className="rounded-3xl bg-[#F5F5F7] p-7 sm:p-8 flex flex-col justify-between gap-4 border border-black/[0.06]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center border border-black/[0.08]">
                    {item.icon}
                  </div>
                  <span className="text-xs font-mono text-[#555555]">{item.subtitle}</span>
                </div>
                <h3 className="text-xl font-medium tracking-tight text-[#111111]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#555555] leading-relaxed">{item.description}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Part 2: Interactive India EMS & Manufacturing Readiness Stage */}
        <motion.div
          variants={bentoItemVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="rounded-3xl bg-[#111111] text-white p-6 sm:p-10 space-y-8 border border-black/10"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-white/[0.12] pb-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[11px] font-mono tracking-wider uppercase text-white/65">
                <Factory className="w-4 h-4 text-white" />
                <span>India Electronics Manufacturing Services (PLI Pipeline)</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-medium tracking-tight">
                From PCBA &amp; Matter RF Modules to Box-Build Scale
              </h3>
            </div>

            {/* Segmented Tab Switcher */}
            <div className="inline-flex bg-white/10 p-1 rounded-full shrink-0 self-start md:self-auto">
              {(
                [
                  { id: 'ems', label: 'Indian EMS Tiers' },
                  { id: 'rfq', label: 'RFQ Package' },
                  { id: 'workflow', label: 'NPI Workflow' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-white text-[#111111]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'ems' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-2.5">
                {INDIAN_EMS_PARTNERS.map((partner, idx) => {
                  const isSelected = idx === selectedEmsIdx;
                  return (
                    <button
                      key={partner.name}
                      type="button"
                      onClick={() => setSelectedEmsIdx(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-white border-white text-[#111111]'
                          : 'bg-[#1A1A1A] border-white/[0.12] text-white hover:border-white/30'
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-[11px] font-mono ${
                            isSelected ? 'text-[#555555]' : 'text-white/60'
                          }`}
                        >
                          {partner.tier}
                        </div>
                        <div className="text-sm font-medium mt-0.5 truncate">{partner.name}</div>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-[#111111]' : 'text-white/60'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 rounded-2xl bg-[#1A1A1A] border border-white/[0.12] p-6 sm:p-8 space-y-5">
                <div className="space-y-1.5 border-b border-white/[0.12] pb-4">
                  <div className="text-xs font-mono text-white/65">{activeEms.tier}</div>
                  <h4 className="text-2xl font-medium text-white">{activeEms.name}</h4>
                </div>
                <div className="space-y-4 text-sm">
                  <div>
                    <div className="text-xs font-semibold text-white">Core Specialization</div>
                    <p className="text-white/65 mt-1 leading-relaxed">{activeEms.focus}</p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white">
                      Role in ARK AI Router Production
                    </div>
                    <p className="text-white/65 mt-1 leading-relaxed">{activeEms.fit}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rfq' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {RFQ_PACKAGE_ITEMS.map((pkg) => (
                <div
                  key={pkg.code}
                  className="rounded-2xl bg-[#1A1A1A] border border-white/[0.12] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-white/65">
                    <span>{pkg.code}</span>
                    <FileCheck2 className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-base font-medium text-white">{pkg.title}</div>
                  <p className="text-xs text-white/65 leading-relaxed">{pkg.detail}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'workflow' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {ENGAGEMENT_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl bg-[#1A1A1A] border border-white/[0.12] p-6 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-white/65">
                    <span>Stage {item.step}</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <h4 className="text-base font-medium text-white">{item.title}</h4>
                  <p className="text-xs text-white/65 leading-relaxed">{item.summary}</p>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-white/[0.12] flex flex-wrap items-center justify-between gap-4 text-xs text-white/65">
            <span className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-white" />
              <span>RF, Thermal NPU &amp; Matter 1.3 End-of-Line Test Fixtures</span>
            </span>
            <span className="font-mono">Everything Manufactured in India · PLI Ready</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
