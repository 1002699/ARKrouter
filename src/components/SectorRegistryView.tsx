import React, { useState } from 'react';
import { ArrowRight, Database, Lock, ShieldCheck } from 'lucide-react';
import { SECTOR_REGISTRY, SectorId } from '../data/arkRegistry';

interface SectorRegistryViewProps {
  onLaunchSector: (sectorId: SectorId) => void;
}

export const SectorRegistryView: React.FC<SectorRegistryViewProps> = ({ onLaunchSector }) => {
  const [expandedId, setExpandedId] = useState<SectorId>('transportation');

  return (
    <div className="space-y-6">
      <section className="bg-white border border-black/[0.08] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-black/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-lg font-medium text-[#111111]">
              ARK Sector Registry &amp; Data Envelopes
            </h1>
            <p className="text-xs text-[#555555] mt-0.5">
              Eight isolated operational domains with least-privilege field envelopes, regulatory bindings, and financial delegation ceilings.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#555555]">
            8 Designated Sectors · Least-Privilege Enforced
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/[0.08] bg-[#F5F5F7]/60 text-xs font-semibold text-[#555555]">
                <th className="py-2.5 px-4 w-12 font-mono tabular-nums">#</th>
                <th className="py-2.5 px-4">Sector</th>
                <th className="py-2.5 px-4">Agent Codename</th>
                <th className="py-2.5 px-4">Primary Operational Scope</th>
                <th className="py-2.5 px-4 text-right font-mono tabular-nums">Delegation Limit</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] text-sm">
              {SECTOR_REGISTRY.map((sector) => {
                const isExpanded = expandedId === sector.id;
                return (
                  <React.Fragment key={sector.id}>
                    <tr
                      onClick={() => setExpandedId(sector.id)}
                      className={`cursor-pointer transition-colors ${
                        isExpanded ? 'bg-[#F5F5F7]/80' : 'hover:bg-[#F5F5F7]/50'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#555555]">
                        0{sector.index}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#111111] whitespace-nowrap">
                        {sector.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#111111] whitespace-nowrap">
                        {sector.codename}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#555555] max-w-md">
                        {sector.primaryScope}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold text-[#111111] whitespace-nowrap">
                        ${sector.delegationLimitUsd.toLocaleString('en-US')}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLaunchSector(sector.id);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#111111] bg-white border border-black/15 hover:border-[#111111] rounded-full transition-colors whitespace-nowrap shrink-0"
                        >
                          Open Workbench
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-[#F5F5F7]/60">
                        <td colSpan={6} className="px-6 py-5 border-t border-black/[0.08]">
                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="space-y-2">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111111]">
                                <ShieldCheck className="w-4 h-4 text-[#111111]" />
                                Regulatory &amp; Privacy Binding
                              </div>
                              <div className="text-xs text-[#555555] space-y-1.5">
                                <div>
                                  <span className="font-medium text-[#111111]">Frameworks:</span>{' '}
                                  {sector.frameworks.join(' · ')}
                                </div>
                                <div>
                                  <span className="font-medium text-[#111111]">Privacy Protocol:</span>{' '}
                                  {sector.privacyProtocol}
                                </div>
                                <div>
                                  <span className="font-medium text-[#111111]">Source of Truth:</span>{' '}
                                  {sector.sourceOfTruthRegistry}
                                </div>
                              </div>
                            </div>

                            <div className="lg:col-span-2 space-y-2">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111111]">
                                <Database className="w-4 h-4 text-[#111111]" />
                                Authorized Data Envelope (Least Privilege)
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {sector.dataEnvelope.map((env, idx) => (
                                  <div
                                    key={idx}
                                    className="bg-white border border-black/[0.08] rounded-lg p-3 space-y-2"
                                  >
                                    <div className="text-xs font-semibold text-[#111111]">
                                      {env.system}
                                    </div>
                                    <div className="text-xs text-[#555555]">
                                      <span className="font-medium text-emerald-800">Authorized:</span>{' '}
                                      <span className="font-mono">{env.authorizedFields.join(', ')}</span>
                                    </div>
                                    <div className="text-xs text-[#555555] flex items-start gap-1">
                                      <Lock className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5" />
                                      <span>
                                        <span className="font-medium text-red-800">Blocked:</span>{' '}
                                        <span className="font-mono">{env.restrictedFields.join(', ')}</span>
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
