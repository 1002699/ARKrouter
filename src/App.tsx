import React, { useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  ChevronRight,
  Cpu,
  Layers,
  Lock,
  Menu,
  Radio,
  Router,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  bentoContainerVariants,
  bentoItemVariants,
  bentoViewport,
  sectionHeaderVariants,
} from './components/AppleMotion';
import { SECTOR_REGISTRY, SectorId } from './data/arkRegistry';
import { EcosystemExplorer } from './components/EcosystemExplorer';
import { AiRouterMatterSection } from './components/AiRouterMatterSection';
import { ManufacturingBlueprintSection } from './components/ManufacturingBlueprintSection';
import { GovernanceTrustSection } from './components/GovernanceTrustSection';
import { EarlyAccessForm } from './components/EarlyAccessForm';
import { OperatorConsoleView } from './components/OperatorConsoleView';

export default function App() {
  const [viewMode, setViewMode] = useState<'website' | 'console'>('website');
  const [selectedSectorId, setSelectedSectorId] = useState<SectorId>('smart_home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  if (viewMode === 'console') {
    return (
      <OperatorConsoleView
        initialSectorId={selectedSectorId}
        onExitConsole={() => setViewMode('website')}
      />
    );
  }

  const handleJumpToSector = (id: SectorId) => {
    setSelectedSectorId(id);
    const el = document.getElementById('goods-and-services');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-white text-[#111111] flex flex-col">
      {/* Architectural Frosted 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl border-b border-black/[0.08]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          <a
            href="#top"
            aria-label="ARK Innovative Home"
            className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-md"
          >
            <div className="h-11 w-28 overflow-hidden flex items-center justify-center">
              <img
                src="/assets/aistudio/ark-logo_058ba306.svg"
                alt="ARK Innovative"
                referrerPolicy="no-referrer"
                className="w-[232px] h-[116px] max-w-none shrink-0"
              />
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium tracking-[0.04em] text-[#555555]">
            <a
              href="#goods-and-services"
              className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </a>
            <a
              href="#ai-router"
              className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
            >
              AI Router
            </a>
            <a
              href="#manufacturing"
              className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
            >
              Manufacturing
            </a>
            <a
              href="#governance"
              className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
            >
              Governance
            </a>
            <button
              type="button"
              onClick={() => setViewMode('console')}
              className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
            >
              Console
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#early-access"
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              Reserve Router
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-1.5 text-[#111111]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-black/[0.08] bg-white px-4 py-4 space-y-2">
            <a
              href="#goods-and-services"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#111111]"
            >
              Services
            </a>
            <a
              href="#ai-router"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#111111]"
            >
              AI Router
            </a>
            <a
              href="#manufacturing"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#111111]"
            >
              Manufacturing
            </a>
            <a
              href="#governance"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#111111]"
            >
              Governance
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setViewMode('console');
              }}
              className="block w-full text-left py-2 text-sm font-medium text-[#111111]"
            >
              Console
            </button>
            <a
              href="#early-access"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-block mt-2 px-5 py-2 text-xs font-semibold text-white bg-[#111111] rounded-full"
            >
              Reserve Router
            </a>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Stage: Gallery Monochrome Typography + Sculpted #111111 AI Router Showcase */}
        <section className="pt-12 pb-20 lg:pt-16 lg:pb-28 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-4xl mx-auto space-y-6">
              {/* Unobstructed Brand Mark Lockup Matching Pure #FFFFFF Canvas */}
              <div className="h-24 sm:h-28 w-64 sm:w-72 mx-auto overflow-hidden flex items-center justify-center">
                <img
                  src="/assets/aistudio/ark-logo_058ba306.svg"
                  alt="ARK Innovative architectural logo"
                  referrerPolicy="no-referrer"
                  className="w-[460px] sm:w-[500px] h-[230px] sm:h-[250px] max-w-none shrink-0"
                />
              </div>

              <div className="space-y-4">
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#555555]">
                  For humans, work done by humans · Everything manufactured in India · Matter 1.3
                </p>
                <div className="w-16 h-px bg-[#111111]/25 mx-auto" aria-hidden="true" />
              </div>

              <h1 className="text-4xl sm:text-6xl lg:text-[62px] font-normal tracking-[-0.015em] leading-[1.08] text-[#111111] [text-wrap:balance]">
                One AI router at home. Everything connected.
              </h1>
              <p className="text-lg sm:text-xl text-[#555555] leading-relaxed max-w-2xl mx-auto font-normal">
                Built for humans, work done by humans—with everything manufactured in India. ARK Innovative connects transportation, food delivery, grocery, retail, travel, smart home, banking, and telehealth over Matter on an intelligent AI router that replaces your traditional Wi-Fi box.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-5 pt-2">
                <a
                  href="#goods-and-services"
                  className="inline-flex items-center px-7 py-3 text-sm font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Services
                </a>
                <a
                  href="#router-3d-viewer"
                  className="inline-flex items-center gap-1.5 px-6 py-3 text-sm font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Inspect 3D AI Router</span>
                  <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Sculpted #111111 Hardware & Sector Hub Stage */}
            <motion.div
              variants={bentoItemVariants}
              initial="hidden"
              whileInView="visible"
              viewport={bentoViewport}
              className="rounded-3xl bg-[#111111] text-white p-6 sm:p-10 lg:p-12 border border-black/15 space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-white/[0.12]">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-white/[0.06] border border-white/15 flex items-center justify-center shrink-0">
                    <Router className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <div className="text-[11px] font-mono tracking-[0.14em] uppercase text-white/60">
                      ARK-Nexus Edge Core
                    </div>
                    <div className="font-display text-xl sm:text-2xl font-normal tracking-tight text-white mt-0.5">
                      Your Home AI Router &amp; Matter Controller
                    </div>
                  </div>
                </div>
                <div className="text-xs text-white/65 max-w-sm leading-relaxed">
                  Replaces legacy packet routers with on-device AI inference, local Matter mesh control, and automatic privacy redaction.
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-medium text-white/65">
                  Click any sector orchestrated through the ARK AI Router:
                </div>
                <motion.div
                  variants={bentoContainerVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={bentoViewport}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
                >
                  {SECTOR_REGISTRY.map((sector) => (
                    <motion.button
                      key={sector.id}
                      variants={bentoItemVariants}
                      type="button"
                      onClick={() => handleJumpToSector(sector.id)}
                      className="text-left p-4 rounded-2xl bg-white/[0.04] hover:bg-white hover:text-[#111111] border border-white/[0.10] hover:border-white transition-colors duration-150 flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-white/55 group-hover:text-[#555555]">
                          {sector.codename}
                        </div>
                        <div className="text-sm font-medium mt-0.5 truncate">
                          {sector.name}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/50 group-hover:text-[#111111] shrink-0 transition-colors" />
                    </motion.button>
                  ))}
                </motion.div>
              </div>

              <div className="pt-4 border-t border-white/[0.12] flex flex-wrap items-center justify-between gap-4 text-xs text-white/65">
                <span className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Everything manufactured in India · Local PII &amp; PHI isolation enforced</span>
                </span>
                <span className="font-mono">
                  8 Sectors · 32 Capabilities · Human-Gated Legal Actions
                </span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Chapter 01: Who We Are & What We Do (Studio Neutral #F5F5F7 Bento Grid) */}
        <section id="who-we-are" className="py-24 lg:py-32 bg-[#F5F5F7] border-t border-black/[0.06]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            <motion.div
              variants={sectionHeaderVariants}
              initial="hidden"
              whileInView="visible"
              viewport={bentoViewport}
              className="text-center max-w-3xl mx-auto space-y-4"
            >
              <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#555555]">
                Who We Are &amp; What We Do
              </p>
              <div className="w-12 h-px bg-[#111111]/25 mx-auto" aria-hidden="true" />
              <h2 className="text-4xl sm:text-5xl font-normal tracking-[-0.015em] text-[#111111] [text-wrap:balance]">
                Designed for humans, work done by humans.
              </h2>
              <p className="text-lg text-[#555555] leading-relaxed">
                ARK Innovative replaces fragmented apps and cloud silos with one unified operating layer—engineered by people, governed by licensed human oversight, and connected over Matter to serve everyday life.
              </p>
            </motion.div>

            {/* Asymmetric Architectural Bento Grid */}
            <motion.div
              variants={bentoContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={bentoViewport}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              {/* Primary Bento Card (Spans 2 Columns) */}
              <motion.div
                variants={bentoItemVariants}
                className="lg:col-span-2 rounded-3xl bg-[#111111] text-white p-8 sm:p-10 flex flex-col justify-between gap-8 border border-black/10"
              >
                <div className="space-y-4 max-w-xl">
                  <div className="inline-flex items-center gap-2 text-[11px] font-mono tracking-[0.14em] uppercase text-white/65">
                    <Cpu className="w-4 h-4 text-white" />
                    <span>Autonomous Sector Agents</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-medium tracking-tight leading-snug">
                    Eight dedicated AI agents managing daily logistics, wellness, commerce, and compliance.
                  </h3>
                  <p className="text-sm sm:text-base text-white/65 leading-relaxed">
                    Instead of one generic chatbot, ARK assigns a specialized, scope-locked agent to every domain—ARK-Transit for mobility, ARK-Plate for food, ARK-Stock for groceries, ARK-Retail for shopping, ARK-Voyage for travel, ARK-Nexus for smart home, ARK-Vault for finance, and ARK-Pulse for telehealth.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/[0.12] text-xs">
                  <div>
                    <div className="text-white font-medium">Layer 01 · Oversight</div>
                    <div className="text-white/60 mt-1">
                      Human attorneys &amp; operators review flagged decisions
                    </div>
                  </div>
                  <div>
                    <div className="text-white font-medium">Layer 02 · Agents</div>
                    <div className="text-white/60 mt-1">
                      8 scope-locked AI operators verify every action
                    </div>
                  </div>
                  <div>
                    <div className="text-white font-medium">Layer 03 · Edge</div>
                    <div className="text-white/60 mt-1">
                      Home AI Router + Matter hardware mesh
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Right Column Stacked Bento Cards */}
              <div className="space-y-6 flex flex-col">
                <motion.div
                  variants={bentoItemVariants}
                  className="flex-1 rounded-3xl bg-white p-8 border border-black/[0.08] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <Router className="w-6 h-6 text-[#111111]" />
                    <h3 className="text-xl font-medium text-[#111111]">
                      Your router, reimagined.
                    </h3>
                    <p className="text-sm text-[#555555] leading-relaxed">
                      Everything manufactured in India. Passive routers only forward packets—the ARK AI Router runs inference inside your home, protecting personal data locally.
                    </p>
                  </div>
                  <a
                    href="#router-3d-viewer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#111111] hover:underline"
                  >
                    <span>Inspect the 3D AI Router</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                </motion.div>

                <motion.div
                  variants={bentoItemVariants}
                  className="flex-1 rounded-3xl bg-white p-8 border border-black/[0.08] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <Radio className="w-6 h-6 text-[#111111]" />
                    <h3 className="text-xl font-medium text-[#111111]">
                      Connected over Matter.
                    </h3>
                    <p className="text-sm text-[#555555] leading-relaxed">
                      Every smart lock, refrigerator sensor, thermostat, EV charger, and wellness bridge speaks one open Matter standard—no vendor lock-in.
                    </p>
                  </div>
                  <a
                    href="#goods-and-services"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#111111] hover:underline"
                  >
                    <span>Explore connected services</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                </motion.div>
              </div>
            </motion.div>

            {/* Quiet Non-Attorney Assurance Line */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#555555] pt-2">
              <span className="flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-[#111111]" />
                <span>Not a law firm—operational AI paired with licensed human review</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#111111]" />
                <span>Matter 1.3 certified device fabric</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#111111]" />
                <span>Everything manufactured in India · Cryptographic audit trail</span>
              </span>
            </div>
          </div>
        </section>

        {/* Chapter 02: Interactive Goods & Services Showcase */}
        <EcosystemExplorer
          selectedSectorId={selectedSectorId}
          onSelectSector={setSelectedSectorId}
        />

        {/* Chapter 03: AI Router & Matter Deep Dive (Obsidian Stage) */}
        <AiRouterMatterSection />

        {/* Chapter 04: Edge Value & Made in India EMS Blueprint */}
        <ManufacturingBlueprintSection />

        {/* Chapter 05: Privacy & Human-in-the-Loop Governance */}
        <GovernanceTrustSection onOpenConsole={() => setViewMode('console')} />

        {/* Chapter 06: Reserve / Early Access */}
        <EarlyAccessForm />
      </main>

      {/* Architectural Monochrome Footer */}
      <footer className="bg-[#F5F5F7] border-t border-black/[0.08] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <p className="text-xs text-[#555555] leading-relaxed border-b border-black/[0.08] pb-6">
            ARK Innovative is an autonomous operational technology platform. ARK Innovative is not a law firm, does not provide formal legal advice, and does not create attorney-client relationships. All legal-adjacent outputs require human attorney review prior to external reliance.
          </p>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 text-xs text-[#555555]">
            <div className="flex items-center gap-4">
              <div className="h-11 w-28 overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src="/assets/aistudio/ark-logo_058ba306.svg"
                  alt="ARK Innovative"
                  referrerPolicy="no-referrer"
                  className="w-[224px] h-[112px] max-w-none shrink-0"
                />
              </div>
              <div className="font-medium text-[#111111]">
                For humans, work done by humans · Everything manufactured in India
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <a href="#who-we-are" className="hover:text-[#111111] transition-colors">
                Overview
              </a>
              <a href="#goods-and-services" className="hover:text-[#111111] transition-colors">
                Services
              </a>
              <a href="#ai-router" className="hover:text-[#111111] transition-colors">
                AI Router
              </a>
              <a href="#governance" className="hover:text-[#111111] transition-colors">
                Governance
              </a>
              <button
                type="button"
                onClick={() => setViewMode('console')}
                className="text-[#111111] hover:underline font-medium"
              >
                Operator Console
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
