import React, { useState } from 'react';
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
import { SECTOR_REGISTRY, SectorId } from './data/arkRegistry';
import { EcosystemExplorer } from './components/EcosystemExplorer';
import { AiRouterMatterSection } from './components/AiRouterMatterSection';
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
    <div className="min-h-screen bg-white text-[#1D1D1F] flex flex-col">
      {/* Frosted Apple-Style 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-black/[0.06]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-sm font-semibold tracking-tight text-[#1D1D1F] whitespace-nowrap shrink-0"
          >
            ARK Innovative
          </a>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#1D1D1F]/80">
            <a
              href="#who-we-are"
              className="hover:text-[#1D1D1F] transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#goods-and-services"
              className="hover:text-[#1D1D1F] transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </a>
            <a
              href="#ai-router"
              className="hover:text-[#1D1D1F] transition-colors whitespace-nowrap shrink-0"
            >
              AI Router
            </a>
            <a
              href="#governance"
              className="hover:text-[#1D1D1F] transition-colors whitespace-nowrap shrink-0"
            >
              Governance
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#early-access"
              className="hidden sm:inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-white bg-[#0071E3] hover:bg-[#0077ED] rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              Reserve Router
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-1.5 text-[#1D1D1F]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-black/[0.06] bg-white px-4 py-4 space-y-2">
            <a
              href="#who-we-are"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#1D1D1F]"
            >
              Overview
            </a>
            <a
              href="#goods-and-services"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#1D1D1F]"
            >
              Services
            </a>
            <a
              href="#ai-router"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#1D1D1F]"
            >
              AI Router
            </a>
            <a
              href="#governance"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#1D1D1F]"
            >
              Governance
            </a>
            <a
              href="#early-access"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-block mt-2 px-4 py-2 text-xs font-semibold text-white bg-[#0071E3] rounded-full"
            >
              Reserve Router
            </a>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Stage: Centered Apple Typography + Sculpted Obsidian AI Router Hardware Showcase */}
        <section className="pt-16 pb-20 lg:pt-24 lg:pb-28 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            <div className="text-center max-w-4xl mx-auto space-y-6">
              <p className="text-sm font-semibold text-[#0071E3]">
                For humans, work done by humans · Matter 1.3 · 8 Sectors
              </p>
              <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-semibold tracking-[-0.035em] leading-[1.05] text-[#1D1D1F] [text-wrap:balance]">
                One AI router at home. Everything connected.
              </h1>
              <p className="text-lg sm:text-xl text-[#6E6E73] leading-relaxed max-w-2xl mx-auto">
                Built for humans, work done by humans. ARK Innovative connects transportation, food delivery, grocery, retail, travel, smart home, banking, and telehealth over Matter—running on an intelligent AI router that replaces your traditional home Wi-Fi box.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-5 pt-2">
                <a
                  href="#goods-and-services"
                  className="inline-flex items-center px-6 py-3 text-sm font-medium text-white bg-[#0071E3] hover:bg-[#0077ED] rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Services
                </a>
                <a
                  href="#ai-router"
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#0071E3] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Meet the AI Router</span>
                  <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Sculpted Dark Hardware & Sector Hub Stage */}
            <div className="rounded-3xl bg-[#1D1D1F] text-white p-6 sm:p-10 lg:p-12 border border-black/10 space-y-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-white/10">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-zinc-700 to-zinc-900 border border-white/15 flex items-center justify-center shrink-0">
                    <Router className="w-7 h-7 text-[#2997FF]" />
                  </div>
                  <div>
                    <div className="text-xs font-mono text-[#2997FF]">
                      ARK-Nexus Edge Core
                    </div>
                    <div className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                      Your Home AI Router &amp; Matter Controller
                    </div>
                  </div>
                </div>
                <div className="text-xs text-[#A1A1A6] max-w-sm">
                  Replaces legacy packet routers with on-device AI inference, local Matter mesh control, and automatic privacy redaction.
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-medium text-[#A1A1A6]">
                  Click any sector orchestrated through the ARK AI Router:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {SECTOR_REGISTRY.map((sector) => (
                    <button
                      key={sector.id}
                      type="button"
                      onClick={() => handleJumpToSector(sector.id)}
                      className="text-left p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] hover:border-[#2997FF]/60 transition-all duration-150 flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-[#2997FF]">
                          {sector.codename}
                        </div>
                        <div className="text-sm font-semibold text-white mt-0.5 truncate">
                          {sector.name}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#86868B] group-hover:text-white shrink-0 transition-colors" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#A1A1A6]">
                <span className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Local PII &amp; PHI isolation enforced before cloud egress</span>
                </span>
                <span className="font-mono">
                  8 Sectors · 32 Capabilities · Human-Gated Legal Actions
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 01: Who We Are & What We Do (Studio Gray #F5F5F7 Bento Grid) */}
        <section id="who-we-are" className="py-24 lg:py-32 bg-[#F5F5F7]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <p className="text-xs font-semibold text-[#0071E3] tracking-wide">
                Who We Are &amp; What We Do
              </p>
              <h2 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#1D1D1F] [text-wrap:balance]">
                Designed for humans, work done by humans.
              </h2>
              <p className="text-lg text-[#6E6E73] leading-relaxed">
                ARK Innovative replaces fragmented apps and cloud silos with one unified operating layer—engineered by people, governed by licensed human oversight, and connected over Matter to serve everyday life.
              </p>
            </div>

            {/* Asymmetric Apple Bento Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Primary Bento Card (Spans 2 Columns) */}
              <div className="lg:col-span-2 rounded-3xl bg-[#1D1D1F] text-white p-8 sm:p-10 flex flex-col justify-between gap-8">
                <div className="space-y-4 max-w-xl">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2997FF]">
                    <Cpu className="w-4 h-4" />
                    <span>Autonomous Sector Agents</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-snug">
                    Eight dedicated AI agents managing daily logistics, wellness, commerce, and compliance.
                  </h3>
                  <p className="text-sm sm:text-base text-[#A1A1A6] leading-relaxed">
                    Instead of one generic chatbot, ARK assigns a specialized, scope-locked agent to every domain—ARK-Transit for mobility, ARK-Plate for food, ARK-Stock for groceries, ARK-Retail for shopping, ARK-Voyage for travel, ARK-Nexus for smart home, ARK-Vault for finance, and ARK-Pulse for telehealth.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/10 text-xs">
                  <div>
                    <div className="text-white font-semibold">Layer 01 · Oversight</div>
                    <div className="text-[#A1A1A6] mt-1">
                      Human attorneys &amp; operators review flagged decisions
                    </div>
                  </div>
                  <div>
                    <div className="text-white font-semibold">Layer 02 · Agents</div>
                    <div className="text-[#A1A1A6] mt-1">
                      8 scope-locked AI operators verify every action
                    </div>
                  </div>
                  <div>
                    <div className="text-white font-semibold">Layer 03 · Edge</div>
                    <div className="text-[#A1A1A6] mt-1">
                      Home AI Router + Matter hardware mesh
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column Stacked Bento Cards */}
              <div className="space-y-6 flex flex-col">
                <div className="flex-1 rounded-3xl bg-white p-8 border border-black/[0.04] flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <Router className="w-6 h-6 text-[#0071E3]" />
                    <h3 className="text-xl font-semibold text-[#1D1D1F]">
                      Your router, reimagined.
                    </h3>
                    <p className="text-sm text-[#6E6E73] leading-relaxed">
                      Passive routers only forward packets. The ARK AI Router runs inference right inside your home—protecting personal data before anything touches the cloud.
                    </p>
                  </div>
                  <a
                    href="#ai-router"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0071E3] hover:underline"
                  >
                    <span>Inspect the AI Router</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="flex-1 rounded-3xl bg-white p-8 border border-black/[0.04] flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <Radio className="w-6 h-6 text-[#0071E3]" />
                    <h3 className="text-xl font-semibold text-[#1D1D1F]">
                      Connected over Matter.
                    </h3>
                    <p className="text-sm text-[#6E6E73] leading-relaxed">
                      Every smart lock, refrigerator sensor, thermostat, EV charger, and wellness bridge speaks one open Matter standard—no vendor lock-in.
                    </p>
                  </div>
                  <a
                    href="#goods-and-services"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0071E3] hover:underline"
                  >
                    <span>Explore connected services</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Quiet Non-Attorney Assurance Line */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#6E6E73] pt-2">
              <span className="flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-[#0071E3]" />
                <span>Not a law firm—operational AI paired with licensed human review</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#0071E3]" />
                <span>Matter 1.3 certified device fabric</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0071E3]" />
                <span>Cryptographic audit trail on every workflow</span>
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

        {/* Chapter 04: Privacy & Human-in-the-Loop Governance */}
        <GovernanceTrustSection onOpenConsole={() => setViewMode('console')} />

        {/* Chapter 05: Reserve / Early Access */}
        <EarlyAccessForm />
      </main>

      {/* Apple-Style Quiet Structured Footer */}
      <footer className="bg-[#F5F5F7] border-t border-black/[0.08] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <p className="text-xs text-[#6E6E73] leading-relaxed border-b border-black/[0.08] pb-6">
            ARK Innovative is an autonomous operational technology platform. ARK Innovative is not a law firm, does not provide formal legal advice, and does not create attorney-client relationships. All legal-adjacent outputs require human attorney review prior to external reliance.
          </p>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6E6E73]">
            <div className="font-semibold text-[#1D1D1F]">
              ARK Innovative · For humans, work done by humans
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <a href="#who-we-are" className="hover:text-[#1D1D1F]">
                Overview
              </a>
              <a href="#goods-and-services" className="hover:text-[#1D1D1F]">
                Services
              </a>
              <a href="#ai-router" className="hover:text-[#1D1D1F]">
                AI Router
              </a>
              <a href="#governance" className="hover:text-[#1D1D1F]">
                Governance
              </a>
              <button
                type="button"
                onClick={() => setViewMode('console')}
                className="text-[#0071E3] hover:underline font-medium"
              >
                Operator Console
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
