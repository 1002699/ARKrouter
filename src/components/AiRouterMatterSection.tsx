import React, { useState } from 'react';
import {
  Car,
  Check,
  HeartPulse,
  KeyRound,
  Lock,
  Refrigerator,
  Router,
  Thermometer,
  Wifi,
  X,
} from 'lucide-react';
import { MATTER_ROUTER_NODES } from '../data/arkRegistry';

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

  const activeNode =
    MATTER_ROUTER_NODES.find((n) => n.id === selectedNodeId) ?? MATTER_ROUTER_NODES[0];
  const satelliteNodes = MATTER_ROUTER_NODES.filter((n) => n.id !== 'ai-router-core');

  return (
    <section id="ai-router" className="py-24 lg:py-32 bg-black text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Centered Apple Hardware Chapter Headline */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <p className="text-xs font-semibold text-[#2997FF] tracking-wide">
            ARK AI Router &amp; Matter
          </p>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] text-white [text-wrap:balance]">
            Not just Wi-Fi. Your home&rsquo;s local AI brain.
          </h2>
          <p className="text-lg text-[#A1A1A6] leading-relaxed">
            A traditional router moves packets blindly while dozens of cloud apps track your home. The ARK AI Router replaces it—running Matter natively so appliances, chargers, locks, and health sensors stay private, fast, and coordinated.
          </p>
        </div>

        {/* Interactive Dark Hardware Topology + Detail Reader */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Interactive Topology */}
          <div className="lg:col-span-7 rounded-3xl bg-[#1D1D1F] border border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-[#A1A1A6]">
                Click any Matter node to inspect
              </span>
              <span className="text-xs font-mono text-[#2997FF]">
                Matter 1.3 · Thread Border Router
              </span>
            </div>

            {/* Central Router Hub */}
            <button
              type="button"
              onClick={() => setSelectedNodeId('ai-router-core')}
              className={`w-full text-left p-5 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-4 ${
                activeNode.id === 'ai-router-core'
                  ? 'bg-[#0071E3] border-[#0071E3] text-white'
                  : 'bg-black/40 border-white/10 text-white hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                  <Router className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono text-white/80">
                    Central Home Gateway
                  </div>
                  <div className="text-lg font-semibold truncate">ARK AI Router Hub</div>
                </div>
              </div>
              <span className="text-xs font-mono text-white/80 shrink-0">On-Device AI</span>
            </button>

            <div className="border-t border-dashed border-white/15 relative my-1">
              <span className="absolute left-1/2 -top-2.5 -translate-x-1/2 bg-[#1D1D1F] px-3 text-[11px] font-mono text-[#A1A1A6]">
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
                        ? 'bg-[#0071E3] border-[#0071E3] text-white'
                        : 'bg-black/40 border-white/10 text-white hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                        {NODE_ICONS[node.id]}
                      </div>
                      <span className="text-[11px] font-mono text-white/75">
                        {node.connectedAgents[0]}
                      </span>
                    </div>
                    <div>
                      <div className="text-[11px] text-white/70">{node.zone}</div>
                      <div className="text-sm font-semibold mt-0.5 leading-snug">
                        {node.name}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Obsidian Node Spec Card */}
          <div className="lg:col-span-5 rounded-3xl bg-[#1D1D1F] border border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div className="border-b border-white/10 pb-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#2997FF] font-medium">{activeNode.zone}</span>
                  <span className="font-mono text-[#A1A1A6]">
                    {activeNode.connectedAgents.join(' · ')}
                  </span>
                </div>
                <h3 className="text-2xl font-semibold tracking-tight text-white">
                  {activeNode.name}
                </h3>
                <p className="text-sm text-[#A1A1A6] leading-relaxed">{activeNode.summary}</p>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-[#2997FF]" />
                    <span>What It Provides</span>
                  </div>
                  <p className="text-sm text-[#A1A1A6] mt-1 leading-relaxed">
                    {activeNode.whatItProvides}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Router className="w-3.5 h-3.5 text-[#2997FF]" />
                    <span>Matter &amp; AI Router Control</span>
                  </div>
                  <p className="text-sm text-[#A1A1A6] mt-1 leading-relaxed">
                    {activeNode.matterRole} {activeNode.aiRouterAdvantage}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-start gap-2.5 text-xs text-[#A1A1A6]">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <span className="text-white font-medium">Privacy Boundary:</span>{' '}
                {activeNode.privacyRule}
              </span>
            </div>
          </div>
        </div>

        {/* Minimal Spec Comparison Bar */}
        <div className="rounded-3xl bg-[#1D1D1F] border border-white/10 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            <div className="text-sm font-semibold text-[#A1A1A6]">Traditional Home Router</div>
            <ul className="space-y-2 text-sm text-[#A1A1A6]">
              <li className="flex items-center gap-2.5">
                <X className="w-4 h-4 text-white/40 shrink-0" />
                <span>Forwards raw traffic blindly with zero local context</span>
              </li>
              <li className="flex items-center gap-2.5">
                <X className="w-4 h-4 text-white/40 shrink-0" />
                <span>Requires separate manufacturer apps and cloud logins</span>
              </li>
              <li className="flex items-center gap-2.5">
                <X className="w-4 h-4 text-white/40 shrink-0" />
                <span>Automations break whenever internet connectivity drops</span>
              </li>
            </ul>
          </div>
          <div className="space-y-3 md:border-l md:border-white/10 md:pl-8">
            <div className="text-sm font-semibold text-[#2997FF]">ARK AI Router</div>
            <ul className="space-y-2 text-sm text-white">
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
        </div>
      </div>
    </section>
  );
};
