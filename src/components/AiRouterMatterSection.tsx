import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Car,
  Check,
  HeartPulse,
  KeyRound,
  Lock,
  Radio,
  Refrigerator,
  Router,
  Thermometer,
  Wifi,
  X,
} from 'lucide-react';
import {
  bentoContainerVariants,
  bentoItemVariants,
  bentoViewport,
  sectionHeaderVariants,
} from './AppleMotion';
import { MATTER_ROUTER_NODES } from '../data/arkRegistry';
import { MatterDeviceSimulator } from './MatterDeviceSimulator';
import { Router3DShowcaseSection } from './Router3DShowcaseSection';

const NODE_ICONS: Record<string, React.ReactNode> = {
  'ai-router-core': <Router className="w-5 h-5" />,
  'smart-climate-energy': <Thermometer className="w-5 h-5" />,
  'cold-chain-pantry': <Refrigerator className="w-5 h-5" />,
  'ev-mobility-bay': <Car className="w-5 h-5" />,
  'smart-lock-access': <KeyRound className="w-5 h-5" />,
  'telehealth-vitals-bridge': <HeartPulse className="w-5 h-5" />,
};

export const AiRouterMatterSection: React.FC = () => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>(MATTER_ROUTER_NODES[0].id);
  const [showSimulator, setShowSimulator] = useState<boolean>(false);

  const activeNode =
    MATTER_ROUTER_NODES.find((n) => n.id === selectedNodeId) ?? MATTER_ROUTER_NODES[0];
  const satelliteNodes = MATTER_ROUTER_NODES.filter((n) => n.id !== 'ai-router-core');

  return (
    <section id="ai-router" className="py-24 lg:py-32 bg-[#111111] text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Centered Architectural Hardware Chapter Headline */}
        <motion.div
          variants={sectionHeaderVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="text-center max-w-3xl mx-auto space-y-5"
        >
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-white/65">
            ARK AI Router &amp; Matter · Everything Manufactured in India
          </p>
          <div className="w-12 h-px bg-white/25 mx-auto" aria-hidden="true" />
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-normal tracking-[-0.015em] text-white [text-wrap:balance]">
            Not just Wi-Fi. Your home&rsquo;s local AI brain.
          </h2>
          <p className="text-lg text-white/65 leading-relaxed">
            A traditional router moves packets blindly while dozens of cloud apps track your home. The ARK AI Router—engineered with everything manufactured in India—runs Matter natively so appliances, chargers, locks, and health sensors stay private, fast, and coordinated.
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowSimulator((prev) => !prev)}
              aria-expanded={showSimulator}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-medium rounded-full bg-white text-[#111111] hover:bg-white/90 transition-colors whitespace-nowrap shrink-0"
            >
              <Radio className="w-3.5 h-3.5" />
              {showSimulator ? 'Hide Device Simulator' : 'Open Device Simulator'}
            </button>
          </div>
        </motion.div>

        {/* Interactive 3D Hardware Showcase Viewport */}
        <Router3DShowcaseSection />

        {showSimulator && <MatterDeviceSimulator />}

        {/* Interactive Dark Hardware Topology + Detail Reader */}
        <motion.div
          variants={bentoContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
        >
          {/* Left: Interactive Topology */}
          <motion.div
            variants={bentoItemVariants}
            className="lg:col-span-7 rounded-3xl bg-[#1A1A1A] border border-white/[0.12] p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-white/60">
                Click any Matter node to inspect
              </span>
              <span className="text-xs font-mono text-white/75">
                Matter 1.3 · Manufactured in India
              </span>
            </div>

            {/* Central Router Hub */}
            <button
              type="button"
              onClick={() => setSelectedNodeId('ai-router-core')}
              className={`w-full text-left p-5 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-4 ${
                activeNode.id === 'ai-router-core'
                  ? 'bg-white border-white text-[#111111]'
                  : 'bg-[#111111] border-white/[0.12] text-white hover:border-white/30'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                    activeNode.id === 'ai-router-core'
                      ? 'bg-[#111111] text-white'
                      : 'bg-white/10 text-white'
                  }`}
                >
                  <Router className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs font-mono ${
                      activeNode.id === 'ai-router-core' ? 'text-[#555555]' : 'text-white/65'
                    }`}
                  >
                    Central Home Gateway · Manufactured in India
                  </div>
                  <div className="text-lg font-medium truncate">ARK AI Router Hub</div>
                </div>
              </div>
              <span
                className={`text-xs font-mono shrink-0 ${
                  activeNode.id === 'ai-router-core' ? 'text-[#555555]' : 'text-white/65'
                }`}
              >
                On-Device AI
              </span>
            </button>

            <div className="border-t border-dashed border-white/15 relative my-1">
              <span className="absolute left-1/2 -top-2.5 -translate-x-1/2 bg-[#1A1A1A] px-3 text-[11px] font-mono text-white/60">
                Encrypted Local Matter Mesh
              </span>
            </div>

            {/* 5 Connected Nodes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {satelliteNodes.map((node) => {
                const isSelected = node.id === activeNode.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`text-left p-4 rounded-2xl border transition-all duration-150 flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'bg-white border-white text-[#111111]'
                        : 'bg-[#111111] border-white/[0.12] text-white hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          isSelected ? 'bg-[#111111] text-white' : 'bg-white/10 text-white'
                        }`}
                      >
                        {NODE_ICONS[node.id]}
                      </div>
                      <span
                        className={`text-[11px] font-mono ${
                          isSelected ? 'text-[#555555]' : 'text-white/60'
                        }`}
                      >
                        {node.connectedAgents[0]}
                      </span>
                    </div>
                    <div>
                      <div
                        className={`text-[11px] ${
                          isSelected ? 'text-[#555555]' : 'text-white/60'
                        }`}
                      >
                        {node.zone}
                      </div>
                      <div className="text-sm font-medium mt-0.5 leading-snug">
                        {node.name}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Right: Obsidian Node Spec Card */}
          <motion.div
            variants={bentoItemVariants}
            className="lg:col-span-5 rounded-3xl bg-[#1A1A1A] border border-white/[0.12] p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-6">
              <div className="border-b border-white/[0.12] pb-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-white/75 font-medium">{activeNode.zone}</span>
                  <span className="font-mono text-white/55">
                    {activeNode.connectedAgents.join(' · ')}
                  </span>
                </div>
                <h3 className="text-2xl font-medium tracking-tight text-white">
                  {activeNode.name}
                </h3>
                <p className="text-sm text-white/65 leading-relaxed">{activeNode.summary}</p>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-white" />
                    <span>What It Provides</span>
                  </div>
                  <p className="text-sm text-white/65 mt-1 leading-relaxed">
                    {activeNode.whatItProvides}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Router className="w-3.5 h-3.5 text-white" />
                    <span>Matter &amp; AI Router Control</span>
                  </div>
                  <p className="text-sm text-white/65 mt-1 leading-relaxed">
                    {activeNode.matterRole} {activeNode.aiRouterAdvantage}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.12] flex items-start gap-2.5 text-xs text-white/65">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <span className="text-white font-medium">Privacy Boundary:</span>{' '}
                {activeNode.privacyRule}
              </span>
            </div>
          </motion.div>
        </motion.div>

        {/* Minimal Spec Comparison Bar */}
        <motion.div
          variants={bentoItemVariants}
          initial="hidden"
          whileInView="visible"
          viewport={bentoViewport}
          className="rounded-3xl bg-[#1A1A1A] border border-white/[0.12] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8"
        >
          <div className="space-y-3">
            <div className="text-sm font-medium text-white/60">Traditional Home Router</div>
            <ul className="space-y-2 text-sm text-white/60">
              <li className="flex items-center gap-2.5">
                <X className="w-4 h-4 text-white/35 shrink-0" />
                <span>Forwards raw traffic blindly with zero local context</span>
              </li>
              <li className="flex items-center gap-2.5">
                <X className="w-4 h-4 text-white/35 shrink-0" />
                <span>Requires separate manufacturer apps and cloud logins</span>
              </li>
              <li className="flex items-center gap-2.5">
                <X className="w-4 h-4 text-white/35 shrink-0" />
                <span>Automations break whenever internet connectivity drops</span>
              </li>
            </ul>
          </div>
          <div className="space-y-3 md:border-l md:border-white/[0.12] md:pl-8">
            <div className="text-sm font-semibold text-white">ARK AI Router</div>
            <ul className="space-y-2 text-sm text-white/90">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Runs on-device AI inference and redacts PII/PHI locally</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Acts as a native Matter 1.3 Controller and Thread Border Router</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Keeps household locks, climate, and sensors running offline</span>
              </li>
            </ul>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
