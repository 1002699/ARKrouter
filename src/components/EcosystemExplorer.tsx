import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ChevronRight,
  Cpu,
  Radio,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  bentoContainerVariants,
  bentoItemVariants,
  bentoViewport,
  sectionHeaderVariants,
} from './AppleMotion';
import {
  AuditRecord,
  LEGAL_ADJACENT_DISCLAIMER,
  SECTOR_REGISTRY,
  SectorId,
  getSectorById,
} from '../data/arkRegistry';

interface EcosystemExplorerProps {
  selectedSectorId: SectorId;
  onSelectSector: (id: SectorId) => void;
}

export const EcosystemExplorer: React.FC<EcosystemExplorerProps> = ({
  selectedSectorId,
  onSelectSector,
}) => {
  const sector = getSectorById(selectedSectorId);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>(sector.offerings[0].id);
  const [customQuestion, setCustomQuestion] = useState<string>('');
  const [agentResponse, setAgentResponse] = useState<AuditRecord | null>(null);
  const [isAsking, setIsAsking] = useState<boolean>(false);
  const [askError, setAskError] = useState<string | null>(null);

  const activeOffering =
    sector.offerings.find((o) => o.id === selectedOfferingId) ?? sector.offerings[0];

  const handleSectorPick = (id: SectorId) => {
    onSelectSector(id);
    const nextSector = getSectorById(id);
    setSelectedOfferingId(nextSector.offerings[0].id);
    setAgentResponse(null);
    setAskError(null);
  };

  const handleAskAgent = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (trimmed.length < 10) {
      setAskError('Enter at least 10 characters to ask this sector agent.');
      return;
    }
    setIsAsking(true);
    setAskError(null);
    try {
      const res = await fetch('/api/ark/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectorId: sector.id,
          prompt: trimmed,
          crossSectorCleared: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Agent request failed.');
      }
      setAgentResponse(data.record);
    } catch (err: unknown) {
      setAskError(err instanceof Error ? err.message : 'Unable to reach agent service.');
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <section id="goods-and-services" className="py-24 lg:py-32 bg-white border-t border-black/[0.06]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Centered Architectural Chapter Heading */}
        <motion.div
          variants={sectionHeaderVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="text-center max-w-3xl mx-auto space-y-4"
        >
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#555555]">
            Connected Goods &amp; Services
          </p>
          <div className="w-12 h-px bg-[#111111]/25 mx-auto" aria-hidden="true" />
          <h2 className="text-4xl sm:text-5xl font-normal tracking-[-0.015em] text-[#111111] [text-wrap:balance]">
            Eight sectors. Thirty-two connected capabilities.
          </h2>
          <p className="text-lg text-[#555555] leading-relaxed">
            Pick any sector below, then click an individual good or service to see how its ARK agent controls it through startup technology and Matter.
          </p>
        </motion.div>

        {/* Clean Monochrome Segmented Sector Selector */}
        <motion.div
          variants={bentoItemVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="bg-[#F5F5F7] border border-black/[0.06] p-1.5 rounded-2xl grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1"
        >
          {SECTOR_REGISTRY.map((item) => {
            const isActive = item.id === selectedSectorId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSectorPick(item.id)}
                className={`px-3 py-2.5 rounded-xl text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                  isActive
                    ? 'bg-[#111111] text-white shadow-sm'
                    : 'text-[#555555] hover:text-[#111111] hover:bg-white/60'
                }`}
              >
                <div
                  className={`text-[11px] font-mono tabular-nums ${
                    isActive ? 'text-white/70' : 'text-[#555555]'
                  }`}
                >
                  {item.codename}
                </div>
                <div className="text-xs font-medium mt-0.5 line-clamp-1">{item.name}</div>
              </button>
            );
          })}
        </motion.div>

        {/* Interactive Click-to-Read Bento Stage */}
        <motion.div
          variants={bentoContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="rounded-3xl bg-[#F5F5F7] border border-black/[0.06] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left: Sector Title & 4 Clickable Goods/Services */}
          <motion.div variants={bentoItemVariants} className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono text-[#555555] tabular-nums">
                <span>{sector.codename}</span>
                <span aria-hidden="true">·</span>
                <span>Limit ${sector.delegationLimitUsd.toLocaleString('en-US')}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#111111]">
                {sector.name}
              </h3>
              <p className="text-sm text-[#555555] leading-relaxed">{sector.tagline}</p>
            </div>

            <div className="space-y-2.5">
              {sector.offerings.map((offering) => {
                const isItemActive = offering.id === activeOffering.id;
                return (
                  <button
                    key={offering.id}
                    type="button"
                    onClick={() => setSelectedOfferingId(offering.id)}
                    className={`w-full text-left px-5 py-4 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-4 ${
                      isItemActive
                        ? 'bg-[#111111] border-[#111111] text-white shadow-sm'
                        : 'bg-white border-black/[0.06] text-[#111111] hover:border-black/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[11px] font-mono tracking-wider uppercase ${
                          isItemActive ? 'text-white/65' : 'text-[#555555]'
                        }`}
                      >
                        {offering.shortTag}
                      </div>
                      <div className="text-sm font-medium mt-0.5 truncate">
                        {offering.name}
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        isItemActive ? 'text-white/70' : 'text-[#555555]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="pt-2 text-xs text-[#555555] space-y-1">
              <div>{sector.frameworks.join(' · ')}</div>
              <div>{sector.privacyProtocol}</div>
            </div>
          </motion.div>

          {/* Right: Expansive White Product Detail Stage */}
          <motion.div
            variants={bentoItemVariants}
            className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-8 space-y-8 border border-black/[0.08]"
          >
            <div className="space-y-1.5 pb-6 border-b border-black/[0.08]">
              <div className="text-[11px] font-mono tracking-[0.14em] uppercase text-[#555555]">
                {sector.name} / {activeOffering.shortTag}
              </div>
              <h4 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#111111]">
                {activeOffering.name}
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
                  <ShieldCheck className="w-4 h-4 text-[#111111] shrink-0" />
                  <span>What It Provides</span>
                </div>
                <p className="text-sm text-[#555555] leading-relaxed">
                  {activeOffering.whatItProvides}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
                  <Cpu className="w-4 h-4 text-[#111111] shrink-0" />
                  <span>Controlled by {sector.codename}</span>
                </div>
                <p className="text-sm text-[#555555] leading-relaxed">
                  {activeOffering.aiControlMechanism}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
                  <Radio className="w-4 h-4 text-[#111111] shrink-0" />
                  <span>Matter &amp; Startup Tech</span>
                </div>
                <p className="text-sm text-[#555555] leading-relaxed">
                  {activeOffering.matterAndStartupTech}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
                  <UserCheck className="w-4 h-4 text-[#111111] shrink-0" />
                  <span>Human Guardrail</span>
                </div>
                <p className="text-sm text-[#555555] leading-relaxed">
                  {activeOffering.humanGuardrail}
                </p>
              </div>
            </div>

            {/* Live Sector Test Prompt */}
            <div className="pt-6 border-t border-black/[0.08] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#111111]">
                  Ask {sector.codename} live
                </span>
                <div className="flex flex-wrap gap-3">
                  {sector.scenarios.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setCustomQuestion(sc.prompt);
                        handleAskAgent(sc.prompt);
                      }}
                      className="text-xs text-[#111111] hover:underline font-medium whitespace-nowrap"
                    >
                      {sc.title} &rsaquo;
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskAgent(customQuestion);
                }}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  placeholder={`Ask ${sector.codename} about ${activeOffering.name.toLowerCase()}...`}
                  className="flex-1 rounded-xl border border-black/15 bg-[#F5F5F7]/60 px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#555555]/70 focus:bg-white focus:border-[#111111] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isAsking}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isAsking ? 'Running...' : 'Ask Agent'}
                </button>
              </form>

              {askError && (
                <div className="text-xs text-red-600 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{askError}</span>
                </div>
              )}

              {agentResponse && !isAsking && (
                <div className="p-4 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] space-y-2.5">
                  {agentResponse.isLegalAdjacent && (
                    <div className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                      {LEGAL_ADJACENT_DISCLAIMER}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#555555]">
                    <span>
                      {agentResponse.codename} · {agentResponse.complianceCheck.status}
                    </span>
                    <span>
                      {agentResponse.humanReviewRequired ? 'Human Review Required' : 'Autonomous'}
                    </span>
                  </div>
                  <p className="text-sm text-[#111111] leading-relaxed">
                    {agentResponse.operationalSummary}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};
